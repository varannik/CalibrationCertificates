import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { APIGatewayProxyEventV2WithJWTAuthorizer } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { authorize, Forbidden } from "../shared/authz";
import { ask, readSites, readTurns } from "../shared/ask";
import { approveReplacement, getCertificate, logEvent, promoteAfterScan } from "../shared/certificates";
import { toCsv } from "../shared/csv";
import { transaction, type Db } from "../shared/db";
import { parseArea, parseLocation, parseNewInstrument, posText, type Pos } from "../shared/layout";
import { HttpError, badRequest, conflict, isoDate, json, notFound, optionalString, parseBody, requiredString, text } from "../shared/http";
import { logger } from "../shared/logger";
import { principalFromClaims, type Principal } from "../shared/principal";
import { todayInDubai } from "../shared/sites";
import { peopleRoutes } from "./people";
import type { Result, Route } from "./route";

// Presigned URLs carry only the checksum we ask for; the SDK's automatic CRC32 would break browser uploads
const s3 = new S3Client({ requestChecksumCalculation: "WHEN_REQUIRED" });
const VAULT = process.env.VAULT_BUCKET!;
const OPS = process.env.OPS_BUCKET!;
const CERT_PREFIX = process.env.CERT_PREFIX ?? "certificates/";
const SCANNING = process.env.MALWARE_SCAN === "on";
const LINK_SECONDS = 300; // upload and download links live for five minutes

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX64 = /^[0-9a-f]{64}$/i;

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

const id = (v: string | undefined) => {
  if (!v || !UUID.test(v)) throw notFound();
  return v;
};

/** Every database call runs as app_rw with the caller's sites; RLS hides rows from other sites. */
const db = <T>(who: Principal, fn: (db: Db) => Promise<T>) => transaction(fn, { sites: who.sites });

interface InstrumentRow extends Record<string, unknown> {
  id: string;
  site_id: string;
  tag: string;
  interval_months: number;
  row_version: number;
}

async function instrumentOr404(d: Db, instrumentId: string): Promise<InstrumentRow> {
  const row = await d.one<InstrumentRow>("select id, site_id, tag, interval_months, row_version from instrument where id = cast(:id as uuid)", { id: instrumentId });
  if (!row) throw notFound("Instrument not found");
  return row;
}

const INSTRUMENT_COLUMNS = `i.id, i.site_id, i.unit, i.area, i.tag, i.type, i.description, i.make, i.range_text, i.units, i.serial,
  i.class, i.interval_months, to_char(i.last_calibrated, 'YYYY-MM-DD') as last_calibrated, to_char(i.due_on, 'YYYY-MM-DD') as due_on,
  i.pos_x, i.pos_y, i.pos_z, i.row_version, i.updated_at`;

/** The pin a row holds, or null when the model places it round its area. */
const posOf = (r: Record<string, unknown>): Pos | null =>
  r.pos_x === null || r.pos_x === undefined ? null : [Number(r.pos_x), Number(r.pos_y), Number(r.pos_z)];

/** A display name for a Cognito subject, from the person table the /v1/me call keeps up to date. */
const nameOf = (col: string) => `(select coalesce(p.name, p.email) from person p where p.sub = ${col})`;

/** The open out-of-tolerance review, if any: the adjusted or failed calibration that opened it. */
const REVIEW = `case when i.review_event_id is null then null else (
    select json_build_object('eventId', e.id, 'result', e.result, 'recordedBy', e.actor, 'recordedByName', ${nameOf("e.actor")},
                             'recordedAt', e.occurred_at, 'changes', e.changes)
      from calibration_event e where e.id = i.review_event_id) end as review`;

/** A replacement that has arrived and waits for a quality engineer's decision. */
const PENDING = `(select json_build_object('id', cv.id, 'version', cv.version, 'uploadedBy', cv.uploaded_by,
                          'uploadedByName', ${nameOf("cv.uploaded_by")}, 'uploadedAt', cv.uploaded_at,
                          'reason', cv.replace_reason, 'scanStatus', cv.scan_status)
     from certificate_version cv
    where cv.instrument_id = i.id and cv.status = 'pending' and cv.s3_version_id is not null
    order by cv.version desc limit 1) as pending`;

/** The Data API returns json columns as text. */
const parsed = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : (v ?? null));
const withJson = <T extends Record<string, unknown>>(row: T, cols: string[]) => {
  const out: Record<string, unknown> = { ...row };
  for (const c of cols) if (c in out) out[c] = parsed(out[c]);
  return out as T;
};

export const AUDIT_KINDS = ["ISO 9001 surveillance", "ISO 9001 recertification", "CO₂ verification", "HSE inspection", "Customer audit", "Other"];
const REVIEW_EFFECTS: Record<string, string> = {
  none: "No effect on earlier readings",
  corrected: "Readings corrected for the period",
  reassessed: "Product or CO₂ quantities reassessed",
};

/** The site with the audit date a quality engineer entered, and the date it replaced. */
async function siteRecord(d: Db, site: string) {
  const row = await d.one<Record<string, unknown> & { audit_on: string | null; last_change: unknown }>(
    `select s.id, s.name, to_char(s.audit_on, 'YYYY-MM-DD') as audit_on, s.audit_kind, s.audit_set_by,
            ${nameOf("s.audit_set_by")} as audit_set_by_name, s.audit_set_at,
            (select e.changes from site_event e where e.site_id = s.id order by e.occurred_at desc, e.id desc limit 1) as last_change
       from site s where s.id = :site and s.id = any (app_sites())`,
    { site },
  );
  if (!row) return undefined;
  const change = (parsed(row.last_change) ?? []) as { field: string; from: string | null }[];
  return {
    id: row.id,
    name: row.name,
    audit: row.audit_on
      ? {
          on: row.audit_on,
          kind: row.audit_kind,
          setBy: row.audit_set_by,
          setByName: row.audit_set_by_name,
          setAt: row.audit_set_at,
          previousOn: change.find((c) => c.field === "audit_on")?.from ?? null,
        }
      : null,
  };
}

// ---------------------------------------------------------------- routes

const routes: Route[] = [
  ["GET", /^\/v1\/me$/, async ({ who }) => {
    if (who.name || who.email) {
      await db(who, (d) =>
        d.exec(
          `insert into person (sub, name, email, seen_at) values (:sub, :name, :email, now())
           on conflict (sub) do update set name = coalesce(excluded.name, person.name), email = coalesce(excluded.email, person.email), seen_at = now()`,
          { sub: who.sub, name: who.name ?? null, email: who.email ?? null },
        ),
      );
    }
    return json(200, who);
  }],

  // The register for one site
  ["GET", /^\/v1\/instruments$/, async ({ who, query }) => {
    const site = requiredString(query.site, "site", 40);
    await authorize(who, "Read", { type: "Site", id: site, site });
    const rows = await db(who, (d) =>
      d.query(
        `select ${INSTRUMENT_COLUMNS},
                (select cv.id from certificate_version cv where cv.instrument_id = i.id and cv.status = 'current') as current_certificate_id,
                (select cv.version from certificate_version cv where cv.instrument_id = i.id and cv.status = 'current') as current_certificate_version,
                ${PENDING}, ${REVIEW}
           from instrument i where i.site_id = :site order by i.unit, i.area, i.tag`,
        { site },
      ),
    );
    return json(200, { site, instruments: rows.map((r) => withJson(r, ["pending", "review"])) });
  }],

  // One instrument with its certificate versions and history
  ["GET", /^\/v1\/instruments\/(?<id>[^/]+)$/, async ({ who, params }) => {
    const instrumentId = id(params.id);
    const result = await db(who, async (d) => {
      const instrument = await d.one<InstrumentRow>(`select ${INSTRUMENT_COLUMNS}, ${REVIEW} from instrument i where i.id = cast(:id as uuid)`, { id: instrumentId });
      if (!instrument) throw notFound("Instrument not found");
      await authorize(who, "Read", { type: "Instrument", id: instrumentId, site: instrument.site_id });
      const certificates = await d.query(
        `select id, version, status, scan_status, certificate_no, laboratory, to_char(calibrated_on, 'YYYY-MM-DD') as calibrated_on, size_bytes, sha256,
                uploaded_by, ${nameOf("uploaded_by")} as uploaded_by_name, uploaded_at, approved_by, ${nameOf("approved_by")} as approved_by_name, approved_at,
                rejected_by, ${nameOf("rejected_by")} as rejected_by_name, rejected_at, reject_reason, replace_reason, s3_version_id is not null as arrived
           from certificate_version where instrument_id = cast(:id as uuid) order by version desc`,
        { id: instrumentId },
      );
      const history = await d.query(
        `select e.id, e.kind, e.occurred_at, e.actor, ${nameOf("e.actor")} as actor_name, e.result, e.changes, e.certificate_id,
                (select cv.version from certificate_version cv where cv.id = e.certificate_id) as certificate_version, e.note
           from calibration_event e where e.instrument_id = cast(:id as uuid) order by e.occurred_at desc, e.id desc limit 200`,
        { id: instrumentId },
      );
      return { instrument: withJson(instrument, ["review"]), certificates, history: history.map((h) => withJson(h, ["changes"])) };
    });
    return json(200, result);
  }],

  // Add an instrument to an existing site: one of its areas on the plant model, pinned where it sits
  ["POST", /^\/v1\/instruments$/, async ({ who, body }) => {
    const n = parseNewInstrument(body(), todayInDubai());
    await authorize(who, "AddInstrument", { type: "Site", id: n.site, site: n.site });
    const created = await db(who, async (d) => {
      const taken = await d.one("select 1 as x from instrument where site_id = :site and tag = :tag", { site: n.site, tag: n.tag });
      if (taken) throw conflict(`${n.tag} is already in this site's register`);
      const row = await d.one<{ id: string; due_on: string | null }>(
        `insert into instrument (site_id, unit, area, tag, type, description, make, range_text, units, serial, class, interval_months,
                                 last_calibrated, due_on, pos_x, pos_y, pos_z)
         values (:site, :unit, :area, :tag, :type, :description, :make, :range_text, :units, :serial, :class, :months,
                 cast(:last as date),
                 (cast(:last as date) + make_interval(months => cast(:months as integer)) - interval '1 day')::date,
                 :x, :y, :z)
         returning id, to_char(due_on, 'YYYY-MM-DD') as due_on`,
        {
          site: n.site, unit: n.unit, area: n.area, tag: n.tag, type: n.type, description: n.description, make: n.make,
          range_text: n.rangeText, units: n.units, serial: n.serial, class: n.cls, months: n.intervalMonths, last: n.lastCalibrated,
          x: n.location[0], y: n.location[1], z: n.location[2],
        },
      );
      const set = (field: string, to: unknown) => (to === null || to === undefined ? [] : [{ field, from: null, to }]);
      await logEvent(d, {
        instrumentId: row!.id, kind: "created", actor: who.sub, note: "Added on the register page",
        changes: [
          ...set("tag", n.tag), ...set("unit", n.unit), ...set("area", n.area), ...set("type", n.type), ...set("class", n.cls),
          ...set("description", n.description), ...set("make", n.make), ...set("range_text", n.rangeText), ...set("units", n.units),
          ...set("serial", n.serial), ...set("interval_months", n.intervalMonths), ...set("last_calibrated", n.lastCalibrated),
          ...set("due_on", row!.due_on), { field: "location", from: null, to: posText(n.location) },
        ],
      });
      return d.one(`select ${INSTRUMENT_COLUMNS} from instrument i where i.id = cast(:id as uuid)`, { id: row!.id });
    });
    return json(201, created);
  }],

  // Edit details; a change of interval needs the ChangeInterval permission too. Optimistic locking on row_version.
  // The area is one of the unit's areas on the plant model; moving to another area unpins the instrument unless a new
  // pin comes with it.
  ["PATCH", /^\/v1\/instruments\/(?<id>[^/]+)$/, async ({ who, params, body }) => {
    const instrumentId = id(params.id);
    const b = body();
    const seen = Number(b.rowVersion);
    if (!Number.isInteger(seen)) throw badRequest("rowVersion is required");
    const editable = { description: "description", make: "make", rangeText: "range_text", units: "units", serial: "serial" } as const;
    const updated = await db(who, async (d) => {
      const current = await d.one<Record<string, unknown> & InstrumentRow>(`select ${INSTRUMENT_COLUMNS} from instrument i where i.id = cast(:id as uuid)`, { id: instrumentId });
      if (!current) throw notFound("Instrument not found");
      await authorize(who, "EditDetails", { type: "Instrument", id: instrumentId, site: current.site_id });
      const changes: { field: string; from: unknown; to: unknown }[] = [];
      const next: Record<string, string | number | null> = {};
      for (const [key, column] of Object.entries(editable)) {
        if (!(key in b)) continue;
        const value = optionalString(b[key], key, 300);
        if ((current[column] ?? null) !== value) { changes.push({ field: column, from: current[column] ?? null, to: value }); next[column] = value; }
      }
      const was = (current.area as string | null) ?? null;
      // an instrument the register left without an area may stay so; one with an area moves only to another of its unit
      const area = !("area" in b) || ((b.area === null || b.area === "") && was === null) ? was : parseArea(b.area, current.site_id, String(current.unit));
      if (area !== was) { changes.push({ field: "area", from: was, to: area }); next.area = area; }
      const before = posOf(current);
      const pos = "location" in b ? parseLocation(b.location, current.site_id, area) : next.area !== undefined ? null : before;
      if (posText(pos) !== posText(before)) {
        changes.push({ field: "location", from: posText(before), to: posText(pos) });
        next.pos_x = pos?.[0] ?? null; next.pos_y = pos?.[1] ?? null; next.pos_z = pos?.[2] ?? null;
      }
      if ("intervalMonths" in b) {
        const months = Number(b.intervalMonths);
        if (!Number.isInteger(months) || months < 1 || months > 60) throw badRequest("intervalMonths must be 1 to 60");
        if (months !== current.interval_months) {
          await authorize(who, "ChangeInterval", { type: "Instrument", id: instrumentId, site: current.site_id });
          changes.push({ field: "interval_months", from: current.interval_months, to: months });
          next.interval_months = months;
        }
      }
      if (changes.length === 0) return current;
      const sets = Object.keys(next).map((c) => `${c} = :${c}`).join(", ");
      const count = await d.exec(
        `update instrument set ${sets}, row_version = row_version + 1, updated_at = now() where id = cast(:id as uuid) and row_version = :seen`,
        { ...next, id: instrumentId, seen },
      );
      if (count !== 1) throw conflict("Someone else changed this instrument; reload and try again");
      await logEvent(d, { instrumentId, kind: "edit", actor: who.sub, changes });
      return d.one(`select ${INSTRUMENT_COLUMNS} from instrument i where i.id = cast(:id as uuid)`, { id: instrumentId });
    });
    return json(200, updated);
  }],

  // Record a calibration: the next due date is computed from the interval
  ["POST", /^\/v1\/instruments\/(?<id>[^/]+)\/calibrations$/, async ({ who, params, body }) => {
    const instrumentId = id(params.id);
    const b = body();
    const calibratedOn = isoDate(b.calibratedOn, "calibratedOn");
    const result = String(b.result ?? "");
    if (!["pass", "adjusted", "fail"].includes(result)) throw badRequest("result must be pass, adjusted or fail");
    const note = optionalString(b.note, "note", 2000);
    if (calibratedOn > todayInDubai()) throw badRequest("calibratedOn cannot be in the future");
    const out = await db(who, async (d) => {
      const inst = await instrumentOr404(d, instrumentId);
      await authorize(who, "RecordCalibration", { type: "Instrument", id: instrumentId, site: inst.site_id });
      const before = await d.one<{ due_on: string | null; last_calibrated: string | null }>(
        "select to_char(last_calibrated, 'YYYY-MM-DD') as last_calibrated, to_char(due_on, 'YYYY-MM-DD') as due_on from instrument where id = cast(:id as uuid)",
        { id: instrumentId },
      );
      const row = await d.one<{ due_on: string; last_calibrated: string }>(
        `update instrument
            set last_calibrated = cast(:on as date),
                due_on = case when :result = 'fail' then cast(:on as date)
                              else (cast(:on as date) + make_interval(months => interval_months) - interval '1 day')::date end,
                row_version = row_version + 1, updated_at = now()
          where id = cast(:id as uuid)
          returning to_char(last_calibrated, 'YYYY-MM-DD') as last_calibrated, to_char(due_on, 'YYYY-MM-DD') as due_on`,
        { id: instrumentId, on: calibratedOn, result },
      );
      const eventId = await logEvent(d, {
        instrumentId, kind: "calibration", actor: who.sub, result, note,
        changes: [
          { field: "last_calibrated", from: before?.last_calibrated ?? null, to: row!.last_calibrated },
          { field: "due_on", from: before?.due_on ?? null, to: row!.due_on },
        ],
      });
      if (result !== "pass") await d.exec("update instrument set review_event_id = :e where id = cast(:id as uuid)", { e: eventId, id: instrumentId });
      return { ...row, reviewOpen: result !== "pass" };
    });
    return json(201, out);
  }],

  // Start a certificate upload: a pending version and a five-minute upload link that S3 checks against the SHA-256
  ["POST", /^\/v1\/instruments\/(?<id>[^/]+)\/certificates$/, async ({ who, params, body }) => {
    const instrumentId = id(params.id);
    const b = body();
    const sha256 = String(b.sha256 ?? "").toLowerCase();
    if (!HEX64.test(sha256)) throw badRequest("sha256 must be the file's SHA-256 as 64 hex characters");
    const size = Number(b.sizeBytes);
    if (!Number.isInteger(size) || size < 1 || size > 25 * 1024 * 1024) throw badRequest("sizeBytes must be between 1 byte and 25 MB");
    const certificateNo = optionalString(b.certificateNo, "certificateNo", 100);
    const laboratory = optionalString(b.laboratory, "laboratory", 200);
    const calibratedOn = b.calibratedOn ? isoDate(b.calibratedOn, "calibratedOn") : null;
    const reason = optionalString(b.replaceReason, "replaceReason", 1000);

    const { certificateId, key } = await db(who, async (d) => {
      const inst = await instrumentOr404(d, instrumentId);
      const hasCurrent = await d.one("select 1 from certificate_version where instrument_id = cast(:id as uuid) and status = 'current'", { id: instrumentId });
      await authorize(who, hasCurrent ? "RequestReplacement" : "UploadCertificate", { type: "Instrument", id: instrumentId, site: inst.site_id });
      if (hasCurrent && !reason) throw badRequest("replaceReason is required when a current certificate exists");
      const certId = randomUUID();
      const objectKey = `${CERT_PREFIX}${inst.site_id}/${inst.tag.replace(/[^A-Za-z0-9._-]/g, "_")}/${certId}.pdf`;
      await d.exec(
        `insert into certificate_version (id, instrument_id, version, s3_key, sha256, size_bytes, certificate_no, laboratory, calibrated_on, replace_reason, uploaded_by)
         values (cast(:cert as uuid), cast(:inst as uuid),
                 (select coalesce(max(version), 0) + 1 from certificate_version where instrument_id = cast(:inst as uuid)),
                 :key, :sha, :size, :no, :lab, cast(:on as date), :reason, :by)`,
        { cert: certId, inst: instrumentId, key: objectKey, sha: sha256, size, no: certificateNo, lab: laboratory, on: calibratedOn, reason, by: who.sub },
      );
      await logEvent(d, { instrumentId, kind: "certificate", actor: who.sub, certificateId: certId, note: hasCurrent ? "Replacement upload started" : "Upload started" });
      return { certificateId: certId, key: objectKey };
    });

    const checksum = Buffer.from(sha256, "hex").toString("base64");
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: VAULT, Key: key, ContentType: "application/pdf", ContentLength: size, ChecksumSHA256: checksum }),
      { expiresIn: LINK_SECONDS, unhoistableHeaders: new Set(["x-amz-checksum-sha256"]) },
    );
    return json(201, {
      certificateId,
      upload: { method: "PUT", url: uploadUrl, headers: { "content-type": "application/pdf", "x-amz-checksum-sha256": checksum } },
      next: SCANNING ? "The file is scanned for malware after upload" : "Call /uploaded after the upload finishes",
    });
  }],

  // The browser calls this after its PUT; it records the S3 version (and promotes the file when scanning is off)
  ["POST", /^\/v1\/certificates\/(?<id>[^/]+)\/uploaded$/, async ({ who, params }) => {
    const certId = id(params.id);
    const out = await db(who, async (d) => {
      const cert = await getCertificate(d, certId);
      if (!cert) throw notFound("Certificate not found");
      if (cert.uploaded_by !== who.sub) throw new Forbidden("UploadCertificate");
      const head = await s3.send(new HeadObjectCommand({ Bucket: VAULT, Key: cert.s3_key })).catch(() => undefined);
      if (!head) throw conflict("The file has not arrived yet");
      await d.exec("update certificate_version set s3_version_id = coalesce(s3_version_id, :v) where id = cast(:id as uuid)", { id: certId, v: head.VersionId ?? null });
      if (SCANNING) return { status: "scanning" };
      await d.exec("update certificate_version set scan_status = 'not_scanned' where id = cast(:id as uuid) and scan_status = 'pending'", { id: certId });
      return { status: await promoteAfterScan(d, { ...cert, scan_status: "not_scanned" }, who.sub) };
    });
    return json(200, out);
  }],

  // A quality engineer at the site, who did not upload it, approves a replacement
  ["POST", /^\/v1\/certificates\/(?<id>[^/]+)\/approve$/, async ({ who, params }) => {
    const certId = id(params.id);
    await db(who, async (d) => {
      const cert = await getCertificate(d, certId);
      if (!cert) throw notFound("Certificate not found");
      await authorize(who, "ApproveReplacement", { type: "CertificateVersion", id: certId, site: cert.site_id, uploadedBy: cert.uploaded_by });
      if (cert.status !== "pending") throw conflict(`Version ${cert.version} is ${cert.status}`);
      if (!["clean", "not_scanned"].includes(cert.scan_status)) throw conflict("The file has not passed the malware scan");
      await approveReplacement(d, cert, who.sub);
    });
    return json(200, { status: "current" });
  }],

  // The same four-eyes rule rejects a replacement; the version stays in the history as rejected
  ["POST", /^\/v1\/certificates\/(?<id>[^/]+)\/reject$/, async ({ who, params, body }) => {
    const certId = id(params.id);
    const reason = requiredString(body().reason, "reason", 1000);
    await db(who, async (d) => {
      const cert = await getCertificate(d, certId);
      if (!cert) throw notFound("Certificate not found");
      await authorize(who, "RejectReplacement", { type: "CertificateVersion", id: certId, site: cert.site_id, uploadedBy: cert.uploaded_by });
      if (cert.status !== "pending") throw conflict(`Version ${cert.version} is ${cert.status}`);
      await d.exec(
        "update certificate_version set status = 'rejected', rejected_by = :by, rejected_at = now(), reject_reason = :reason where id = cast(:id as uuid)",
        { id: certId, by: who.sub, reason },
      );
      await logEvent(d, { instrumentId: cert.instrument_id, kind: "rejection", actor: who.sub, certificateId: certId, note: reason, changes: [{ field: "certificate", to: `v${cert.version} rejected` }] });
    });
    return json(200, { status: "rejected" });
  }],

  // A quality engineer who did not record the adjusted or failed calibration closes its out-of-tolerance review
  ["POST", /^\/v1\/instruments\/(?<id>[^/]+)\/review$/, async ({ who, params, body }) => {
    const instrumentId = id(params.id);
    const b = body();
    const effect = String(b.effect ?? "");
    if (!REVIEW_EFFECTS[effect]) throw badRequest("effect must be none, corrected or reassessed");
    const note = requiredString(b.note, "note", 2000);
    await db(who, async (d) => {
      const row = await d.one<{ site_id: string; review_event_id: number | null; recorded_by: string | null }>(
        `select i.site_id, i.review_event_id, e.actor as recorded_by
           from instrument i left join calibration_event e on e.id = i.review_event_id where i.id = cast(:id as uuid)`,
        { id: instrumentId },
      );
      if (!row) throw notFound("Instrument not found");
      if (!row.review_event_id) throw conflict("No out-of-tolerance review is open for this instrument");
      await authorize(who, "ReviewCalibration", { type: "CalibrationReview", id: String(row.review_event_id), site: row.site_id, recordedBy: row.recorded_by ?? "unknown" });
      const count = await d.exec(
        "update instrument set review_event_id = null, row_version = row_version + 1, updated_at = now() where id = cast(:id as uuid) and review_event_id = :e",
        { id: instrumentId, e: row.review_event_id },
      );
      if (count !== 1) throw conflict("Someone else closed this review; reload to see it");
      await logEvent(d, { instrumentId, kind: "review", actor: who.sub, note: `${REVIEW_EFFECTS[effect]}. ${note}`, changes: [{ field: "out_of_tolerance_review", from: "open", to: "closed" }] });
    });
    return json(200, { status: "closed" });
  }],

  // Download any version that passed the scan, by its exact S3 version
  ["GET", /^\/v1\/certificates\/(?<id>[^/]+)\/download$/, async ({ who, params, query }) => {
    const certId = id(params.id);
    const cert = await db(who, async (d) => {
      const c = await getCertificate(d, certId);
      if (!c) throw notFound("Certificate not found");
      await authorize(who, "Read", { type: "CertificateVersion", id: certId, site: c.site_id, uploadedBy: c.uploaded_by });
      return c;
    });
    if (!["clean", "not_scanned"].includes(cert.scan_status) || !cert.s3_version_id) throw conflict("This file is not available for download");
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: VAULT,
        Key: cert.s3_key,
        VersionId: cert.s3_version_id,
        ResponseContentDisposition: `${query.inline === "1" ? "inline" : "attachment"}; filename="${cert.tag.replace(/[^A-Za-z0-9._-]/g, "_")}-v${cert.version}.pdf"`,
        ResponseContentType: "application/pdf",
      }),
      { expiresIn: LINK_SECONDS },
    );
    return json(200, { url, expiresIn: LINK_SECONDS });
  }],

  // The site and the audit date a quality engineer entered
  ["GET", /^\/v1\/sites\/(?<site>[a-z0-9-]+)$/, async ({ who, params }) => {
    const site = params.site;
    await authorize(who, "Read", { type: "Site", id: site, site });
    const out = await db(who, (d) => siteRecord(d, site));
    if (!out) throw notFound("Site not found");
    return json(200, out);
  }],

  // Enter or change the audit date; each change is kept in site_event
  ["PUT", /^\/v1\/sites\/(?<site>[a-z0-9-]+)\/audit$/, async ({ who, params, body }) => {
    const site = params.site;
    const b = body();
    const auditOn = isoDate(b.auditOn, "auditOn");
    if (auditOn <= todayInDubai()) throw badRequest("The audit date must be after today");
    const kind = requiredString(b.kind, "kind", 60);
    if (!AUDIT_KINDS.includes(kind)) throw badRequest(`kind must be one of: ${AUDIT_KINDS.join(", ")}`);
    await authorize(who, "SetAuditDate", { type: "Site", id: site, site });
    const out = await db(who, async (d) => {
      const cur = await d.one<{ audit_on: string | null; audit_kind: string | null }>(
        "select to_char(audit_on, 'YYYY-MM-DD') as audit_on, audit_kind from site where id = :site and id = any (app_sites())",
        { site },
      );
      if (!cur) throw notFound("Site not found");
      if (cur.audit_on !== auditOn || cur.audit_kind !== kind) {
        await d.exec(
          `update site set audit_on = cast(:on as date), audit_kind = :kind, audit_set_by = :by, audit_set_at = now()
            where id = :site and id = any (app_sites())`,
          { site, on: auditOn, kind, by: who.sub },
        );
        await d.exec(
          "insert into site_event (site_id, kind, actor, changes) values (:site, 'audit_date', :by, cast(:changes as jsonb))",
          { site, by: who.sub, changes: [{ field: "audit_on", from: cur.audit_on, to: auditOn }, { field: "audit_kind", from: cur.audit_kind, to: kind }] },
        );
      }
      return siteRecord(d, site);
    });
    return json(200, out);
  }],

  // Recent changes across the site, newest first; the one-off register import is summarised, not listed
  ["GET", /^\/v1\/sites\/(?<site>[a-z0-9-]+)\/activity$/, async ({ who, params, query }) => {
    const site = params.site;
    await authorize(who, "Read", { type: "Site", id: site, site });
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 12));   // 500: the overview's Show all activity
    const out = await db(who, async (d) => {
      const events = await d.query(
        `select * from (
           select 'instrument' as scope, e.kind, e.occurred_at, e.actor, ${nameOf("e.actor")} as actor_name, e.result, e.note, e.changes,
                  i.id as instrument_id, i.tag, (select cv.version from certificate_version cv where cv.id = e.certificate_id) as certificate_version
             from calibration_event e join instrument i on i.id = e.instrument_id
            where i.site_id = :site and e.kind <> 'import'
           union all
           select 'site', s.kind, s.occurred_at, s.actor, ${nameOf("s.actor")}, null::text, null::text, s.changes, null::uuid, null::text, null::int
             from site_event s where s.site_id = :site
         ) a order by a.occurred_at desc limit :limit`,
        { site, limit },
      );
      const imported = await d.one(
        `select count(*)::int as instruments, min(e.occurred_at) as at
           from calibration_event e join instrument i on i.id = e.instrument_id where i.site_id = :site and e.kind = 'import'`,
        { site },
      );
      return { events: events.map((e) => withJson(e, ["changes"])), imported: imported?.instruments ? imported : null };
    });
    return json(200, out);
  }],

  // Ask the advisor: the configured Claude model on Bedrock with three read-only tools over this site's register
  ["POST", /^\/v1\/sites\/(?<site>[a-z0-9-]+)\/ask$/, async ({ who, params, body }) => {
    const site = params.site;
    const turns = readTurns(body().messages);
    await authorize(who, "Read", { type: "Site", id: site, site });
    const out = await ask((fn) => db(who, fn), [site], todayInDubai(), turns);
    return json(200, out);
  }],

  // The same over several sites' registers together (the advisor with All sites chosen); each needs Read
  ["POST", /^\/v1\/ask$/, async ({ who, body }) => {
    const b = body();
    const sites = readSites(b.sites), turns = readTurns(b.messages);
    for (const site of sites) await authorize(who, "Read", { type: "Site", id: site, site });
    const out = await ask((fn) => db(who, fn), sites, todayInDubai(), turns);
    return json(200, out);
  }],

  // Latest audit recommendation and spoken briefing for a site
  ["GET", /^\/v1\/sites\/(?<site>[a-z0-9-]+)\/recommendation$/, async ({ who, params }) => {
    const site = params.site;
    await authorize(who, "Read", { type: "Site", id: site, site });
    const out = await db(who, async (d) => {
      const rec = await d.one(
        `select id, site_id, generated_at, to_char(audit_on, 'YYYY-MM-DD') as audit_on, to_char(window_start, 'YYYY-MM-DD') as window_start,
                to_char(window_end, 'YYYY-MM-DD') as window_end, to_char(campaign_start, 'YYYY-MM-DD') as campaign_start,
                to_char(campaign_end, 'YYYY-MM-DD') as campaign_end, readiness_without_pct, readiness_with_pct, narrative, model_id,
                prompt_version, status, decided_by, decided_at
           from audit_recommendation where site_id = :site order by generated_at desc limit 1`,
        { site },
      );
      const briefing = await d.one<{ audio_key: string; script: string; created_at: string }>(
        "select audio_key, script, created_at from briefing where site_id = :site order by created_at desc limit 1",
        { site },
      );
      return { rec, briefing };
    });
    const audioUrl = out.briefing
      ? await getSignedUrl(s3, new GetObjectCommand({ Bucket: OPS, Key: out.briefing.audio_key }), { expiresIn: LINK_SECONDS })
      : null;
    return json(200, { recommendation: out.rec ?? null, briefing: out.briefing ? { ...out.briefing, audioUrl } : null });
  }],

  ["POST", /^\/v1\/recommendations\/(?<id>[^/]+)\/decision$/, async ({ who, params, body }) => {
    const recId = id(params.id);
    const decision = String(body().decision ?? "");
    if (!["accepted", "dismissed"].includes(decision)) throw badRequest("decision must be accepted or dismissed");
    await db(who, async (d) => {
      const rec = await d.one<{ site_id: string; status: string }>("select site_id, status from audit_recommendation where id = cast(:id as uuid)", { id: recId });
      if (!rec) throw notFound("Recommendation not found");
      await authorize(who, "DecideRecommendation", { type: "Recommendation", id: recId, site: rec.site_id });
      if (rec.status !== "proposed") throw conflict(`Already ${rec.status}`);
      await d.exec(
        "update audit_recommendation set status = :decision, decided_by = :by, decided_at = now() where id = cast(:id as uuid)",
        { id: recId, decision, by: who.sub },
      );
    });
    return json(200, { status: decision });
  }],

  // The register as CSV, for auditors and spreadsheets
  ["GET", /^\/v1\/export$/, async ({ who, query }) => {
    const site = requiredString(query.site, "site", 40);
    await authorize(who, "Export", { type: "Site", id: site, site });
    const rows = await db(who, (d) =>
      d.query(
        `select i.tag, i.unit, i.area, i.type, i.description, i.make, i.range_text, i.units, i.serial, i.class, i.interval_months,
                to_char(i.last_calibrated, 'YYYY-MM-DD') as last_calibrated, to_char(i.due_on, 'YYYY-MM-DD') as due_on,
                cv.certificate_no, cv.laboratory, cv.version as certificate_version
           from instrument i left join certificate_version cv on cv.instrument_id = i.id and cv.status = 'current'
          where i.site_id = :site order by i.unit, i.area, i.tag`,
        { site },
      ),
    );
    const columns = ["tag", "unit", "area", "type", "description", "make", "range_text", "units", "serial", "class", "interval_months", "last_calibrated", "due_on", "certificate_no", "laboratory", "certificate_version"];
    return text(200, toCsv(rows, columns), "text/csv; charset=utf-8", `calibration-register-${site}.csv`);
  }],

  // The People page, for super admins only (services/api/people.ts)
  ...peopleRoutes,
];

// ---------------------------------------------------------------- entry point

export const handler = async (event: Event): Promise<Result> => {
  const method = event.requestContext.http.method;
  const path = event.rawPath;
  if (method === "GET" && path === "/health") return json(200, { ok: true });

  try {
    const who = principalFromClaims(event.requestContext.authorizer?.jwt?.claims as Record<string, unknown> | undefined);
    // a super admin's token has every role and site; one issued before that may have none and still manages people. Cedar checks every route
    if (!who.admin && (who.roles.length === 0 || who.sites.length === 0)) return json(403, { message: "Your account has no calibration role or site yet" });
    for (const [m, pattern, run] of routes) {
      if (m !== method) continue;
      const match = pattern.exec(path);
      if (!match) continue;
      return await run({
        who,
        params: (match.groups ?? {}) as Record<string, string>,
        query: event.queryStringParameters ?? {},
        body: () => parseBody(event.body, event.isBase64Encoded),
      });
    }
    return json(404, { message: "No such route" });
  } catch (err) {
    if (err instanceof HttpError) return json(err.status, { message: err.message, ...(err.code ? { code: err.code } : {}) });
    if (err instanceof Forbidden) return json(403, { message: err.message });
    logger.error("Unhandled error", { error: err as Error, method, path });
    return json(500, { message: "Something went wrong; the error has been logged" });
  }
};
