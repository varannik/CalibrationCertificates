import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { randomUUID } from "node:crypto";
import { authorize, Forbidden } from "../shared/authz";
import { approveReplacement, getCertificate, logEvent, promoteAfterScan } from "../shared/certificates";
import { toCsv } from "../shared/csv";
import { transaction, type Db } from "../shared/db";
import { HttpError, badRequest, conflict, isoDate, json, notFound, optionalString, parseBody, requiredString, text } from "../shared/http";
import { logger } from "../shared/logger";
import { principalFromClaims, type Principal } from "../shared/principal";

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
type Result = APIGatewayProxyStructuredResultV2;
interface Ctx {
  who: Principal;
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  body: () => Record<string, unknown>;
}
type Handler = (ctx: Ctx) => Promise<Result>;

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
  i.row_version, i.updated_at`;

// ---------------------------------------------------------------- routes

const routes: [string, RegExp, Handler][] = [
  ["GET", /^\/v1\/me$/, async ({ who }) => json(200, who)],

  // The register for one site
  ["GET", /^\/v1\/instruments$/, async ({ who, query }) => {
    const site = requiredString(query.site, "site", 40);
    await authorize(who, "Read", { type: "Site", id: site, site });
    const rows = await db(who, (d) =>
      d.query(
        `select ${INSTRUMENT_COLUMNS},
                (select cv.id from certificate_version cv where cv.instrument_id = i.id and cv.status = 'current') as current_certificate_id
           from instrument i where i.site_id = :site order by i.unit, i.area, i.tag`,
        { site },
      ),
    );
    return json(200, { site, instruments: rows });
  }],

  // One instrument with its certificate versions and history
  ["GET", /^\/v1\/instruments\/(?<id>[^/]+)$/, async ({ who, params }) => {
    const instrumentId = id(params.id);
    const result = await db(who, async (d) => {
      const instrument = await d.one<InstrumentRow>(`select ${INSTRUMENT_COLUMNS} from instrument i where i.id = cast(:id as uuid)`, { id: instrumentId });
      if (!instrument) throw notFound("Instrument not found");
      await authorize(who, "Read", { type: "Instrument", id: instrumentId, site: instrument.site_id });
      const certificates = await d.query(
        `select id, version, status, scan_status, certificate_no, laboratory, calibrated_on, size_bytes, uploaded_by, uploaded_at, approved_by, approved_at, replace_reason
           from certificate_version where instrument_id = cast(:id as uuid) order by version desc`,
        { id: instrumentId },
      );
      const history = await d.query(
        `select id, kind, occurred_at, actor, result, changes, certificate_id, note
           from calibration_event where instrument_id = cast(:id as uuid) order by occurred_at desc, id desc limit 200`,
        { id: instrumentId },
      );
      return { instrument, certificates, history };
    });
    return json(200, result);
  }],

  // Edit details; a change of interval needs the ChangeInterval permission too. Optimistic locking on row_version.
  ["PATCH", /^\/v1\/instruments\/(?<id>[^/]+)$/, async ({ who, params, body }) => {
    const instrumentId = id(params.id);
    const b = body();
    const seen = Number(b.rowVersion);
    if (!Number.isInteger(seen)) throw badRequest("rowVersion is required");
    const editable = { area: "area", description: "description", make: "make", rangeText: "range_text", units: "units", serial: "serial" } as const;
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
    const out = await db(who, async (d) => {
      const inst = await instrumentOr404(d, instrumentId);
      await authorize(who, "RecordCalibration", { type: "Instrument", id: instrumentId, site: inst.site_id });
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
      await logEvent(d, { instrumentId, kind: "calibration", actor: who.sub, result, note, changes: [{ field: "due_on", to: row!.due_on }] });
      return row;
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

  // Download any version that passed the scan, by its exact S3 version
  ["GET", /^\/v1\/certificates\/(?<id>[^/]+)\/download$/, async ({ who, params }) => {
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
        ResponseContentDisposition: `attachment; filename="${cert.tag.replace(/[^A-Za-z0-9._-]/g, "_")}-v${cert.version}.pdf"`,
      }),
      { expiresIn: LINK_SECONDS },
    );
    return json(200, { url, expiresIn: LINK_SECONDS });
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
];

// ---------------------------------------------------------------- entry point

export const handler = async (event: Event): Promise<Result> => {
  const method = event.requestContext.http.method;
  const path = event.rawPath;
  if (method === "GET" && path === "/health") return json(200, { ok: true });

  try {
    const who = principalFromClaims(event.requestContext.authorizer?.jwt?.claims as Record<string, unknown> | undefined);
    if (who.roles.length === 0 || who.sites.length === 0) return json(403, { message: "Your account has no calibration role or site yet" });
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
    if (err instanceof HttpError) return json(err.status, { message: err.message });
    if (err instanceof Forbidden) return json(403, { message: err.message });
    logger.error("Unhandled error", { error: err as Error, method, path });
    return json(500, { message: "Something went wrong; the error has been logged" });
  }
};
