/**
 * Development only (make web-demo, CALIB_FIXTURES=1): an in-memory stand-in for the calibration API, seeded from
 * db/seed/register.csv with a few sample certificates, two replacements waiting and one open out-of-tolerance review,
 * so the dashboard runs without AWS. It mirrors the API's routes and its role rules closely enough to try every screen.
 * The production build never imports this file (see lib/api.ts).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { AUDIT_KINDS, addDaysIso, todayIso, type Role } from "./calib";
import { CLASSES, INSTRUMENT_TYPES, onPad, posText, siteLayout, unitOfArea, type Pos } from "./layout";
import { peopleFixture } from "./fixtures-people";

type Row = Record<string, unknown>;
interface Cert { id: string; instrument_id: string; version: number; status: string; scan_status: string; certificate_no: string | null; laboratory: string | null; calibrated_on: string | null; size_bytes: number; sha256: string; uploaded_by: string; uploaded_at: string; approved_by: string | null; approved_at: string | null; rejected_by: string | null; rejected_at: string | null; reject_reason: string | null; replace_reason: string | null; arrived: boolean }
interface Ev { id: number; instrument_id: string; kind: string; occurred_at: string; actor: string; result: string | null; changes: Row[]; certificate_id: string | null; note: string | null }
interface Inst extends Row { id: string; site_id: string; tag: string; unit: string; area: string | null; interval_months: number; last_calibrated: string | null; due_on: string | null; pos_x: number | null; pos_y: number | null; pos_z: number | null; row_version: number; review_event_id: number | null }

const PEOPLE: Record<string, { name: string; email: string; role: Role }> = {
  u_quality: { name: "Aisha K.", email: "aisha.k@example.com", role: "quality" },
  u_quality2: { name: "Daniel R.", email: "daniel.r@example.com", role: "quality" },
  u_tech: { name: "Ravi M.", email: "ravi.m@example.com", role: "technician" },
  u_viewer: { name: "Mariam A.", email: "mariam.a@example.com", role: "viewer" },
  u_manager: { name: "Omar S.", email: "omar.s@example.com", role: "manager" },
  u_admin: { name: "Lina H.", email: "lina.h@example.com", role: "manager" }, // a super admin: /api/dev/role?r=admin
};
const SITES = ["holcim", "fujairah"];

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

// the counter lives on globalThis with the data, so a hot reload of this file never hands out an id already in use
const ids = globalThis as unknown as { __calibSeq?: number };
const uuid = () => `00000000-0000-4000-8000-${String((ids.__calibSeq = (ids.__calibSeq ?? 0) + 1)).padStart(12, "0")}`;
const at = (day: string, hm = "09:00") => `${day}T${hm}:00.000+04:00`;

function seed() {
  const [head, ...lines] = parseCsv(readFileSync(path.join(process.cwd(), "..", "db", "seed", "register.csv"), "utf8"));
  const col = (r: string[], k: string) => r[head.indexOf(k)] ?? "";
  const imported = addDaysIso(todayIso(), -25);
  const instruments: Inst[] = lines.map((r) => ({
    id: uuid(), site_id: "holcim", unit: col(r, "unit"), area: col(r, "area") || null, tag: col(r, "tag"), type: col(r, "type"), description: col(r, "description") || null,
    make: col(r, "make") || null, range_text: col(r, "range") || null, units: col(r, "units") || null, serial: col(r, "serial") || null, class: col(r, "class") || "P",
    interval_months: Number(col(r, "interval_months")) || 12, last_calibrated: col(r, "last_calibrated") || null, due_on: col(r, "due_on") || null,
    pos_x: null, pos_y: null, pos_z: null, row_version: 1, updated_at: at(imported), review_event_id: null,
  }));
  const certs: Cert[] = [];
  const events: Ev[] = [];
  let ev = 0;
  const log = (e: Omit<Ev, "id">) => { events.push({ id: ++ev, ...e }); return ev; };
  for (const i of instruments) log({ instrument_id: i.id, kind: "import", occurred_at: at(imported, "06:00"), actor: "import", result: null, changes: [], certificate_id: null, note: null });
  const byTag = (t: string) => instruments.find((i) => i.tag === t) ?? instruments[0];
  const cert = (i: Inst, version: number, status: string, by: string, day: string, extra: Partial<Cert> = {}) => {
    const c: Cert = { id: uuid(), instrument_id: i.id, version, status, scan_status: "not_scanned", certificate_no: `NCL-26-${400 + certs.length}`, laboratory: "Northgate Calibration Lab", calibrated_on: i.last_calibrated, size_bytes: 2900 + version * 40, sha256: "", uploaded_by: by, uploaded_at: at(day, "10:15"), approved_by: null, approved_at: null, rejected_by: null, rejected_at: null, reject_reason: null, replace_reason: null, arrived: true, ...extra };
    c.sha256 = Buffer.from(`${c.id}${c.certificate_no}`).toString("hex").padEnd(64, "0").slice(0, 64);
    certs.push(c);
    log({ instrument_id: i.id, kind: "certificate", occurred_at: c.uploaded_at, actor: by, result: null, changes: [], certificate_id: c.id, note: status === "current" ? `Version ${version} is the current certificate` : `Version ${version} uploaded; replacement awaits approval` });
    return c;
  };
  const d = (n: number) => addDaysIso(todayIso(), n);
  for (const [tag, by, day] of [["TE-CX-01", "u_tech", d(-21)], ["PT-GW-01", "u_tech", d(-21)], ["CLD-01", "u_quality", d(-19)], ["PSV-0201", "u_quality", d(-13)]] as const) cert(byTag(tag), 1, "current", by, day);
  { const i = byTag("CLD-2-01"); cert(i, 1, "current", "u_quality", d(-19)); cert(i, 2, "pending", "u_tech", d(-1), { replace_reason: "Laboratory reissued a corrected certificate", certificate_no: "NCL-26-0461" }); }
  { const i = byTag("MI-V-03"); cert(i, 1, "current", "u_tech", d(-17)); cert(i, 2, "pending", "u_quality", d(-2), { replace_reason: "Clearer scan of the same certificate" }); }
  { // a calibration found out of tolerance: adjusted, with its review open
    const i = byTag("PT-0103A"), prev = { cal: i.last_calibrated, due: i.due_on };
    i.last_calibrated = d(-3);
    const next = new Date(`${d(-3)}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + i.interval_months); next.setUTCDate(next.getUTCDate() - 1);
    i.due_on = next.toISOString().slice(0, 10);
    i.review_event_id = log({ instrument_id: i.id, kind: "calibration", occurred_at: at(d(-3), "11:40"), actor: "u_tech", result: "adjusted", note: "As found +0.6% of span at 20 bar(g); zero and span trimmed, then verified at five points.", certificate_id: null, changes: [{ field: "last_calibrated", from: prev.cal, to: i.last_calibrated }, { field: "due_on", from: prev.due, to: i.due_on }] });
  }
  return { instruments, certs, events, files: new Map<string, Uint8Array>(), audits: {} as Record<string, Row>, siteEvents: [] as Row[] };
}

const g = globalThis as unknown as { __calibFixtures?: ReturnType<typeof seed> };
const db = () => (g.__calibFixtures ??= seed());

async function me() {
  const jar = await cookies();
  const role = jar.get("calib.devrole")?.value;
  if (role === "admin") {
    // the log-in time comes from when the role was chosen, so the 15-minute rule for risky changes can be tried
    const authTime = Number(jar.get("calib.devauth")?.value) || Math.floor(Date.now() / 1000);
    // a super admin holds every role at every site, as the pre-token function gives them
    return { sub: "u_admin", roles: ["viewer", "technician", "quality", "manager"] as Role[], sites: SITES, name: PEOPLE.u_admin.name, email: PEOPLE.u_admin.email, admin: true as const, authTime };
  }
  const sub = Object.keys(PEOPLE).find((k) => PEOPLE[k].role === role) ?? "u_quality";
  return { sub, roles: [PEOPLE[sub].role], sites: SITES, name: PEOPLE[sub].name, email: PEOPLE[sub].email };
}
const nameOf = (sub: string | null) => (sub && PEOPLE[sub] ? PEOPLE[sub].name : null);
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const no = (action: string) => json(403, { message: `Not allowed: ${action}` });

function listRow(i: Inst) {
  const s = db();
  const current = s.certs.find((c) => c.instrument_id === i.id && c.status === "current");
  const p = s.certs.filter((c) => c.instrument_id === i.id && c.status === "pending" && c.arrived).sort((a, b) => b.version - a.version)[0];
  const r = i.review_event_id ? s.events.find((e) => e.id === i.review_event_id) : null;
  return {
    ...i, current_certificate_id: current?.id ?? null, current_certificate_version: current?.version ?? null,
    pending: p ? { id: p.id, version: p.version, uploadedBy: p.uploaded_by, uploadedByName: nameOf(p.uploaded_by), uploadedAt: p.uploaded_at, reason: p.replace_reason, scanStatus: p.scan_status } : null,
    review: r ? { eventId: r.id, result: r.result, recordedBy: r.actor, recordedByName: nameOf(r.actor), recordedAt: r.occurred_at, changes: r.changes } : null,
  };
}
const siteRecord = (site: string) => {
  const a = db().audits[site] as { on: string; kind: string; setBy: string; setAt: string; previousOn: string | null } | undefined;
  return { id: site, name: site === "holcim" ? "Holcim CO2 capture and liquefaction" : "Fujairah CO2 injection", audit: a ? { ...a, setByName: nameOf(a.setBy) } : null };
};
const pdf = (title: string) => {
  const text = `BT /F1 18 Tf 56 770 Td (${title.replace(/[()\\]/g, "")}) Tj ET\nBT /F1 11 Tf 56 740 Td (Sample certificate for local development. Not a calibration record.) Tj ET`;
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${text.length} >>\nstream\n${text}\nendstream`];
  let out = "%PDF-1.4\n"; const offs = objs.map((o, n) => { const x = out.length; out += `${n + 1} 0 obj\n${o}\nendobj\n`; return x; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return new TextEncoder().encode(out);
};

/** A stored or sample certificate file, for /api/dev/file. */
export function fixtureFile(id: string): Uint8Array | null {
  const s = db(), c = s.certs.find((x) => x.id === id);
  if (!c) return null;
  const i = s.instruments.find((x) => x.id === c.instrument_id)!;
  return s.files.get(id) ?? pdf(`${i.tag} calibration certificate ${c.certificate_no ?? ""} v${c.version}`);
}
/** Receives an upload PUT, for /api/dev/upload. */
export function fixtureUpload(id: string, bytes: Uint8Array): boolean {
  const c = db().certs.find((x) => x.id === id);
  if (!c || c.arrived) return false;
  db().files.set(id, bytes);
  return true;
}

const sampleAnswer = (sites: string[]) => json(200, {
  answer: `This is the local sample mode, so Claude is not called. In test and prod the question goes to Claude Opus 5.5 on Bedrock in London (on dev, Claude Haiku 4.5 for now), which reads the ${sites.join(" and ")} register${sites.length > 1 ? "s" : ""} through three read-only tools and names its sources. [Sample]`,
  model: "fixtures",
});

export async function fixtureApi(p: string, init: RequestInit): Promise<Response> {
  const who = await me(), has = (...roles: Role[]) => roles.some((r) => who.roles.includes(r));
  await io(); // the seed and timestamps read the clock: request time only
  // CALIB_FIXTURES_DELAY_MS slows every call, to see loading states locally
  const delay = Number(process.env.CALIB_FIXTURES_DELAY_MS ?? 0);
  if (delay > 0) await new Promise((r) => setTimeout(r, delay));
  const s = db();
  const method = (init.method ?? "GET").toUpperCase();
  const url = new URL(p, "http://fixtures");
  const body = init.body ? JSON.parse(String(init.body)) : {};
  const m = (re: RegExp) => re.exec(url.pathname)?.groups ?? null;
  const field = has("technician", "quality");
  const log = (e: Omit<Ev, "id" | "occurred_at" | "actor">) => { const id = s.events.length + 1; s.events.push({ id, occurred_at: new Date().toISOString(), actor: who.sub, ...e }); return id; };
  let r: Record<string, string> | null;

  if (method === "GET" && url.pathname === "/v1/me") return json(200, who);
  const people = peopleFixture(method, url, body, who);
  if (people) return people;
  if (method === "GET" && url.pathname === "/v1/instruments") {
    const site = url.searchParams.get("site");
    return json(200, { site, instruments: s.instruments.filter((i) => i.site_id === site).map(listRow) });
  }
  // the same checks as services/shared/layout.ts, against the same layout
  const pinOk = (site: string, area: string | null, v: unknown): Pos | string => {
    const unit = area ? unitOfArea(site, area) : undefined;
    if (!unit) return "Choose an area of the plant before pinning the instrument";
    if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) return "location must be [x, y, z] in metres";
    const p = v.map((n: number) => Math.round(n * 100) / 100) as Pos;
    return onPad(unit, p) ? p : `That spot is outside ${unit.label}: pin it on the unit's ground or equipment`;
  };
  const posOf = (i: Inst): Pos | null => (i.pos_x === null || i.pos_x === undefined ? null : [Number(i.pos_x), Number(i.pos_y), Number(i.pos_z)]);
  if (method === "POST" && url.pathname === "/v1/instruments") {
    const site = String(body.site ?? ""), area = String(body.area ?? ""), tag = String(body.tag ?? "").trim();
    if (!field || !who.sites.includes(site)) return no("AddInstrument");
    if (!siteLayout(site)) return json(400, { message: `${site} has no plant model yet, so it cannot take instruments` });
    const unit = unitOfArea(site, area);
    if (!unit) return json(400, { message: `${area} is not an area on the ${siteLayout(site)!.name} plant model` });
    if (!/^[A-Za-z0-9][A-Za-z0-9 ._/()+-]{0,39}$/.test(tag)) return json(400, { message: "The tag takes letters, digits, spaces and - . _ / ( ) +, up to 40 characters" });
    const type = INSTRUMENT_TYPES.find((t) => t.type === body.type);
    if (!type) return json(400, { message: `type must be one of: ${INSTRUMENT_TYPES.map((t) => t.type).join(", ")}` });
    const cls = body.class ? String(body.class) : type.cls;
    if (!CLASSES.some((c) => c.code === cls)) return json(400, { message: `class must be one of ${CLASSES.map((c) => c.code).join(", ")}` });
    const months = Number(body.intervalMonths);
    if (!Number.isInteger(months) || months < 1 || months > 60) return json(400, { message: "intervalMonths must be 1 to 60" });
    const last = body.lastCalibrated ? String(body.lastCalibrated) : null;
    if (last && last > todayIso()) return json(400, { message: "The last calibration cannot be in the future" });
    if (body.location == null) return json(400, { message: "Pin the instrument on the plant model first" });
    const pos = pinOk(site, area, body.location);
    if (typeof pos === "string") return json(400, { message: pos });
    if (s.instruments.some((x) => x.site_id === site && x.tag === tag)) return json(409, { message: `${tag} is already in this site's register` });
    let due: string | null = null;
    if (last) { const d = new Date(`${last}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + months); d.setUTCDate(d.getUTCDate() - 1); due = d.toISOString().slice(0, 10); }
    const text = (k: string) => (typeof body[k] === "string" && body[k].trim() ? String(body[k]).trim() : null);
    const i: Inst = {
      id: uuid(), site_id: site, unit: unit.name, area, tag, type: type.type, description: text("description"), make: text("make"), range_text: text("rangeText"),
      units: text("units"), serial: text("serial"), class: cls, interval_months: months, last_calibrated: last, due_on: due,
      pos_x: pos[0], pos_y: pos[1], pos_z: pos[2], row_version: 1, updated_at: new Date().toISOString(), review_event_id: null,
    };
    s.instruments.push(i);
    const set = (f: string, to: unknown) => (to === null || to === undefined ? [] : [{ field: f, from: null, to }]);
    log({
      instrument_id: i.id, kind: "created", result: null, certificate_id: null, note: "Added on the register page",
      changes: [...set("tag", tag), ...set("unit", unit.name), ...set("area", area), ...set("type", type.type), ...set("class", cls), ...set("description", i.description),
        ...set("make", i.make), ...set("range_text", i.range_text), ...set("units", i.units), ...set("serial", i.serial), ...set("interval_months", months),
        ...set("last_calibrated", last), ...set("due_on", due), { field: "location", from: null, to: posText(pos) }],
    });
    return json(201, listRow(i));
  }
  if ((r = m(/^\/v1\/instruments\/(?<id>[^/]+)$/))) {
    const i = s.instruments.find((x) => x.id === r!.id);
    if (!i) return json(404, { message: "Instrument not found" });
    if (method === "PATCH") {
      if (!field) return no("EditDetails");
      if (Number(body.rowVersion) !== i.row_version) return json(409, { message: "Someone else changed this instrument; reload and try again" });
      const changes: Row[] = [];
      let area = i.area;
      if ("area" in body && !(body.area == null || body.area === "") ) {
        const u = unitOfArea(i.site_id, String(body.area));
        if (!u) return json(400, { message: `${body.area} is not an area on the plant model` });
        if (u.name !== i.unit) return json(400, { message: `${body.area} belongs to ${u.label}; an instrument stays in its own unit` });
        area = String(body.area);
      }
      const before = posOf(i);
      let pos = "location" in body ? (body.location === null ? null : pinOk(i.site_id, area, body.location)) : area !== i.area ? null : before;
      if (typeof pos === "string") return json(400, { message: pos });
      if (area !== i.area) { changes.push({ field: "area", from: i.area, to: area }); i.area = area; }
      if (posText(pos) !== posText(before)) {
        changes.push({ field: "location", from: posText(before), to: posText(pos) });
        i.pos_x = pos?.[0] ?? null; i.pos_y = pos?.[1] ?? null; i.pos_z = pos?.[2] ?? null;
      }
      for (const [k, c] of Object.entries({ description: "description", make: "make", rangeText: "range_text", units: "units", serial: "serial" })) {
        if (k in body && (i[c] ?? null) !== body[k]) { changes.push({ field: c, from: i[c] ?? null, to: body[k] }); i[c] = body[k]; }
      }
      if ("intervalMonths" in body && Number(body.intervalMonths) !== i.interval_months) {
        if (!has("quality")) return no("ChangeInterval");
        changes.push({ field: "interval_months", from: i.interval_months, to: Number(body.intervalMonths) }); i.interval_months = Number(body.intervalMonths);
      }
      if (changes.length) { i.row_version++; log({ instrument_id: i.id, kind: "edit", result: null, changes, certificate_id: null, note: null }); }
      return json(200, listRow(i));
    }
    const certificates = s.certs.filter((c) => c.instrument_id === i.id).sort((a, b) => b.version - a.version)
      .map((c) => ({ ...c, uploaded_by_name: nameOf(c.uploaded_by), approved_by_name: nameOf(c.approved_by), rejected_by_name: nameOf(c.rejected_by) }));
    const history = s.events.filter((e) => e.instrument_id === i.id).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id)
      .map((e) => ({ ...e, actor_name: nameOf(e.actor), certificate_version: s.certs.find((c) => c.id === e.certificate_id)?.version ?? null }));
    return json(200, { instrument: listRow(i), certificates, history });
  }
  if (method === "POST" && (r = m(/^\/v1\/instruments\/(?<id>[^/]+)\/calibrations$/))) {
    const i = s.instruments.find((x) => x.id === r!.id);
    if (!i) return json(404, { message: "Instrument not found" });
    if (!field) return no("RecordCalibration");
    const on = String(body.calibratedOn), result = String(body.result);
    if (on > todayIso()) return json(400, { message: "calibratedOn cannot be in the future" });
    const before = { cal: i.last_calibrated, due: i.due_on };
    const next = new Date(`${on}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + i.interval_months); next.setUTCDate(next.getUTCDate() - 1);
    i.last_calibrated = on; i.due_on = result === "fail" ? on : next.toISOString().slice(0, 10); i.row_version++;
    const id = log({ instrument_id: i.id, kind: "calibration", result, note: body.note ?? null, certificate_id: null, changes: [{ field: "last_calibrated", from: before.cal, to: on }, { field: "due_on", from: before.due, to: i.due_on }] });
    if (result !== "pass") i.review_event_id = id;
    return json(201, { last_calibrated: on, due_on: i.due_on, reviewOpen: result !== "pass" });
  }
  if (method === "POST" && (r = m(/^\/v1\/instruments\/(?<id>[^/]+)\/certificates$/))) {
    const i = s.instruments.find((x) => x.id === r!.id);
    if (!i) return json(404, { message: "Instrument not found" });
    if (!field) return no("UploadCertificate");
    const hasCurrent = s.certs.some((c) => c.instrument_id === i.id && c.status === "current");
    if (hasCurrent && !body.replaceReason) return json(400, { message: "replaceReason is required when a current certificate exists" });
    const c: Cert = { id: uuid(), instrument_id: i.id, version: Math.max(0, ...s.certs.filter((x) => x.instrument_id === i.id).map((x) => x.version)) + 1, status: "pending", scan_status: "pending", certificate_no: body.certificateNo ?? null, laboratory: body.laboratory ?? null, calibrated_on: body.calibratedOn ?? null, size_bytes: Number(body.sizeBytes), sha256: String(body.sha256), uploaded_by: who.sub, uploaded_at: new Date().toISOString(), approved_by: null, approved_at: null, rejected_by: null, rejected_at: null, reject_reason: null, replace_reason: body.replaceReason ?? null, arrived: false };
    s.certs.push(c);
    return json(201, { certificateId: c.id, upload: { method: "PUT", url: `/api/dev/upload/${c.id}`, headers: { "content-type": "application/pdf" } } });
  }
  if (method === "POST" && (r = m(/^\/v1\/certificates\/(?<id>[^/]+)\/(?<op>uploaded|approve|reject)$/))) {
    const c = s.certs.find((x) => x.id === r!.id);
    if (!c) return json(404, { message: "Certificate not found" });
    if (r.op === "uploaded") {
      if (!s.files.has(c.id)) return json(409, { message: "The file has not arrived yet" });
      c.arrived = true; c.scan_status = "not_scanned";
      const current = s.certs.find((x) => x.instrument_id === c.instrument_id && x.status === "current");
      if (!current) c.status = "current";
      log({ instrument_id: c.instrument_id, kind: "certificate", result: null, changes: [], certificate_id: c.id, note: current ? `Version ${c.version} uploaded; replacement awaits approval` : `Version ${c.version} is the current certificate` });
      return json(200, { status: current ? "awaiting-approval" : "current" });
    }
    if (!has("quality") || c.uploaded_by === who.sub) return no(r.op === "approve" ? "ApproveReplacement" : "RejectReplacement");
    if (c.status !== "pending") return json(409, { message: `Version ${c.version} is ${c.status}` });
    if (r.op === "approve") {
      s.certs.filter((x) => x.instrument_id === c.instrument_id && x.status === "current").forEach((x) => { x.status = "superseded"; });
      Object.assign(c, { status: "current", approved_by: who.sub, approved_at: new Date().toISOString() });
      log({ instrument_id: c.instrument_id, kind: "approval", result: null, certificate_id: c.id, note: null, changes: [{ field: "current_certificate", to: `v${c.version}` }] });
    } else {
      Object.assign(c, { status: "rejected", rejected_by: who.sub, rejected_at: new Date().toISOString(), reject_reason: body.reason });
      log({ instrument_id: c.instrument_id, kind: "rejection", result: null, certificate_id: c.id, note: body.reason, changes: [{ field: "certificate", to: `v${c.version} rejected` }] });
    }
    return json(200, { status: c.status });
  }
  if (method === "POST" && (r = m(/^\/v1\/instruments\/(?<id>[^/]+)\/review$/))) {
    const i = s.instruments.find((x) => x.id === r!.id);
    if (!i?.review_event_id) return json(409, { message: "No out-of-tolerance review is open for this instrument" });
    const recorded = s.events.find((e) => e.id === i.review_event_id)!;
    if (!has("quality") || recorded.actor === who.sub) return no("ReviewCalibration");
    const effect = { none: "No effect on earlier readings", corrected: "Readings corrected for the period", reassessed: "Product or CO₂ quantities reassessed" }[String(body.effect)] ?? "";
    i.review_event_id = null; i.row_version++;
    log({ instrument_id: i.id, kind: "review", result: null, certificate_id: null, note: `${effect}. ${body.note}`, changes: [{ field: "out_of_tolerance_review", from: "open", to: "closed" }] });
    return json(200, { status: "closed" });
  }
  if (method === "GET" && (r = m(/^\/v1\/certificates\/(?<id>[^/]+)\/download$/))) {
    return json(200, { url: `/api/dev/file/${r.id}${url.searchParams.get("inline") === "1" ? "?inline=1" : ""}`, expiresIn: 300 });
  }
  if ((r = m(/^\/v1\/sites\/(?<site>[a-z0-9-]+)(?<rest>\/[a-z]+)?$/))) {
    const site = r.site;
    if (!SITES.includes(site)) return json(404, { message: "Site not found" });
    if (method === "GET" && !r.rest) return json(200, siteRecord(site));
    if (method === "PUT" && r.rest === "/audit") {
      if (!has("quality", "manager")) return no("SetAuditDate");
      if (!AUDIT_KINDS.includes(body.kind)) return json(400, { message: "Unknown kind of audit" });
      if (String(body.auditOn) <= todayIso()) return json(400, { message: "The audit date must be after today" });
      const prev = s.audits[site] as { on: string; kind: string } | undefined;
      if (prev && prev.on === body.auditOn && prev.kind === body.kind) return json(200, siteRecord(site));
      s.audits[site] = { on: body.auditOn, kind: body.kind, setBy: who.sub, setAt: new Date().toISOString(), previousOn: prev?.on ?? null };
      s.siteEvents.push({ site, kind: "audit_date", occurred_at: new Date().toISOString(), actor: who.sub, changes: [{ field: "audit_on", from: prev?.on ?? null, to: body.auditOn }] });
      return json(200, siteRecord(site));
    }
    if (method === "GET" && r.rest === "/activity") {
      const ids = new Map(s.instruments.filter((i) => i.site_id === site).map((i) => [i.id, i.tag]));
      const events = [
        ...s.events.filter((e) => ids.has(e.instrument_id) && e.kind !== "import").map((e) => ({ scope: "instrument", kind: e.kind, occurred_at: e.occurred_at, actor: e.actor, actor_name: nameOf(e.actor), result: e.result, note: e.note, changes: e.changes, instrument_id: e.instrument_id, tag: ids.get(e.instrument_id), certificate_version: s.certs.find((c) => c.id === e.certificate_id)?.version ?? null })),
        ...s.siteEvents.filter((e) => e.site === site).map((e) => ({ scope: "site", kind: e.kind, occurred_at: e.occurred_at, actor: e.actor, actor_name: nameOf(String(e.actor)), result: null, note: null, changes: e.changes, instrument_id: null, tag: null, certificate_version: null })),
      ].sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at))).slice(0, Number(url.searchParams.get("limit")) || 12);
      const imports = s.events.filter((e) => ids.has(e.instrument_id) && e.kind === "import");
      return json(200, { events, imported: imports.length ? { instruments: imports.length, at: imports[0].occurred_at } : null });
    }
    if (method === "GET" && r.rest === "/recommendation") return json(200, { recommendation: null, briefing: null });
    if (method === "POST" && r.rest === "/ask") return sampleAnswer([site]);
  }
  if (method === "POST" && url.pathname === "/v1/ask") {
    const sites = Array.isArray(body.sites) ? body.sites.map(String) : [];
    if (!sites.length || sites.some((x: string) => !who.sites.includes(x))) return no("Read");
    return sampleAnswer(sites);
  }
  if (method === "GET" && url.pathname === "/v1/export") {
    const site = url.searchParams.get("site");
    const lines = ["tag,unit,area,type,due_on", ...s.instruments.filter((i) => i.site_id === site).map((i) => [i.tag, i.unit, i.area ?? "", i.type, i.due_on ?? ""].map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(","))];
    return new Response(lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="calibration-register-${site}.csv"` } });
  }
  return json(404, { message: "No such route" });
}
