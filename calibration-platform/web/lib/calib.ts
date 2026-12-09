/** Shapes the API returns, and pure helpers for dates, status and permissions. Safe in server and client code. */
import { areaLabel } from "./layout";

export type Role = "viewer" | "technician" | "quality" | "manager";
export const ROLE_LABEL: Record<Role, string> = { viewer: "Viewer", technician: "Technician", quality: "Quality engineer", manager: "Manager" };

export interface Me {
  sub: string;
  roles: Role[];
  sites: string[];
  name?: string;
  email?: string;
  /** One of this environment's super admins (up to three, set with make admin): sees People in the menu, and holds every role at every site. */
  admin?: true;
  /** When they last entered their password and code, in seconds since 1970. */
  authTime?: number;
}

/* ---------- the People page (super admin only) ---------- */
export type PersonStatus = "active" | "invited" | "expired" | "disabled" | "reset" | "external";

export interface Person {
  id: string;
  sub: string | null;
  email: string;
  name: string | null;
  status: PersonStatus;
  enabled: boolean;
  role: Role | null;
  sites: "all" | string[];
  admin: boolean;
  you: boolean;
  external: boolean;
  createdAt: string | null;
  changedAt: string | null;
  lastSeen: string | null;
}

export type AccessAction = "invite" | "change_access" | "new_password" | "reset_authenticator" | "sign_out" | "disable" | "enable" | "delete";

export interface AccessEvent {
  id: number;
  occurred_at: string;
  actor: string;
  actor_name: string | null;
  target_sub: string | null;
  target_email: string;
  action: AccessAction;
  changes: Change[];
}

export interface People {
  people: Person[];
  sites: string[];
  emailFrom: string;
}

export const ROLE_WHAT: Record<Role, string> = {
  viewer: "Sees the register, certificates and history. Changes nothing.",
  technician: "Records calibrations, uploads certificates and edits instrument details.",
  quality: "Everything a technician does, plus approving replacements, closing reviews and changing intervals.",
  manager: "Sees everything and sets audit dates. Does no field work.",
};

export interface Pending {
  id: string;
  version: number;
  uploadedBy: string;
  uploadedByName: string | null;
  uploadedAt: string;
  reason: string | null;
  scanStatus: string;
}

export interface Review {
  eventId: number;
  result: "adjusted" | "fail";
  recordedBy: string;
  recordedByName: string | null;
  recordedAt: string;
  changes: Change[];
}

export interface Instrument {
  id: string;
  site_id: string;
  unit: string;
  area: string | null;
  tag: string;
  type: string;
  description: string | null;
  make: string | null;
  range_text: string | null;
  units: string | null;
  serial: string | null;
  class: string;
  interval_months: number;
  last_calibrated: string | null;
  due_on: string | null;
  /** where it is pinned on the plant model, metres in the site frame; null: placed round its area automatically */
  pos_x: number | null;
  pos_y: number | null;
  pos_z: number | null;
  row_version: number;
  current_certificate_id: string | null;
  current_certificate_version: number | null;
  pending: Pending | null;
  review: Review | null;
}

export interface Change {
  field: string;
  from?: unknown;
  to?: unknown;
}

export interface Certificate {
  id: string;
  version: number;
  status: "pending" | "current" | "superseded" | "rejected";
  scan_status: string;
  certificate_no: string | null;
  laboratory: string | null;
  calibrated_on: string | null;
  size_bytes: number;
  sha256: string;
  uploaded_by: string;
  uploaded_by_name: string | null;
  uploaded_at: string;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_by_name: string | null;
  rejected_at: string | null;
  reject_reason: string | null;
  replace_reason: string | null;
  arrived: boolean;
}

export interface HistoryEvent {
  id: number;
  kind: string;
  occurred_at: string;
  actor: string;
  actor_name: string | null;
  result: string | null;
  changes: Change[];
  certificate_id: string | null;
  certificate_version: number | null;
  note: string | null;
}

export interface InstrumentDetail {
  instrument: Instrument;
  certificates: Certificate[];
  history: HistoryEvent[];
}

export interface Audit {
  on: string;
  kind: string;
  setBy: string;
  setByName: string | null;
  setAt: string;
  previousOn: string | null;
}

export interface SiteRecord {
  id: string;
  name: string;
  audit: Audit | null;
}

export interface ActivityEvent {
  scope: "instrument" | "site";
  kind: string;
  occurred_at: string;
  actor: string;
  actor_name: string | null;
  result: string | null;
  note: string | null;
  changes: Change[];
  instrument_id: string | null;
  tag: string | null;
  certificate_version: number | null;
}

export interface Activity {
  events: ActivityEvent[];
  imported: { instruments: number; at: string } | null;
}

export interface Briefing {
  script: string;
  created_at: string;
  audioUrl: string | null;
}

export const AUDIT_KINDS = ["ISO 9001 surveillance", "ISO 9001 recertification", "CO₂ verification", "HSE inspection", "Customer audit", "Other"];

/* ---------- sites ---------- */
export const siteLabel = (id: string) => (id === "holcim" ? "Holcim" : id === "fujairah" ? "Fujairah" : id.charAt(0).toUpperCase() + id.slice(1));
export const SITE_WHAT: Record<string, string> = { holcim: "capture and liquefaction plant", fujairah: "injection site" };

/* ---------- dates: the plants run on Gulf time (UTC+4, no daylight saving) ---------- */
export const DAY = 86_400_000;
export const todayIso = (now = Date.now()) => new Date(now + 4 * 3600_000).toISOString().slice(0, 10);
export const parseIso = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(`${s.slice(0, 10)}T00:00:00Z`) : null);
export const addDaysIso = (iso: string, n: number) => { const d = parseIso(iso)!; d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysBetween = (from: string, to: string) => Math.round((parseIso(to)!.getTime() - parseIso(from)!.getTime()) / DAY);

const fmtWith = (o: Intl.DateTimeFormatOptions) => (s: string | null | undefined) => {
  const d = parseIso(s);
  return d ? d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" }) : "";
};
export const fmtDate = fmtWith({ day: "numeric", month: "short", year: "numeric" });
export const fmtShort = fmtWith({ day: "numeric", month: "short" });
export const fmtLong = fmtWith({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtMonth = fmtWith({ month: "short" });
export const fmtMonthLong = fmtWith({ month: "long", year: "numeric" });

/** A timestamp in Gulf time, e.g. "6 Dec 2026, 11:45". */
export function fmtTime(ts: string | null | undefined) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" });
}
/** "today", "yesterday", "3 days ago" or a date. */
export function ago(ts: string | null | undefined, today = todayIso()) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const n = daysBetween(todayIso(d.getTime()), today);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : fmtShort(todayIso(d.getTime()));
}
export const pl = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- status ---------- */
export type Status = "exp" | "d30" | "ok" | "none";
export const daysToDue = (i: Pick<Instrument, "due_on">, today: string) => (i.due_on ? daysBetween(today, i.due_on) : null);
export function statusOf(i: Pick<Instrument, "due_on">, today: string): Status {
  const d = daysToDue(i, today);
  return d === null ? "none" : d < 0 ? "exp" : d <= 30 ? "d30" : "ok";
}
export function statusText(i: Pick<Instrument, "due_on">, today: string) {
  const d = daysToDue(i, today);
  return d === null ? "No date" : d < 0 ? `Overdue ${-d} d` : d === 0 ? "Due today" : d <= 30 ? `Due in ${d} d` : "In date";
}
export const STATUS_COLOUR: Record<Status, string> = { exp: "#963e32", d30: "#a77618", ok: "#8b9c44", none: "#989077" };

/* ---------- people ---------- */
export const initials = (name: string) => name.split(/[\s.@]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
export const personName = (me: Me | null, sub: string | null | undefined, name: string | null | undefined) =>
  me && sub === me.sub ? "you" : name || "a colleague";
export const displayName = (me: Me) => me.name || me.email?.split("@")[0] || "Signed in";

/* ---------- what the person may do: mirrors the Cedar policies so buttons only show when the API would allow them ---------- */
const has = (me: Me, ...roles: Role[]) => roles.some((r) => me.roles.includes(r));
export const can = {
  fieldWork: (me: Me, site: string) => me.sites.includes(site) && has(me, "technician", "quality"),
  addInstrument: (me: Me, site: string) => me.sites.includes(site) && has(me, "technician", "quality"),
  changeInterval: (me: Me, site: string) => me.sites.includes(site) && has(me, "quality"),
  setAuditDate: (me: Me, site: string) => me.sites.includes(site) && has(me, "quality", "manager"),
  decide: (me: Me, site: string, uploadedBy: string) => me.sites.includes(site) && has(me, "quality") && uploadedBy !== me.sub,
  review: (me: Me, site: string, recordedBy: string) => me.sites.includes(site) && has(me, "quality") && recordedBy !== me.sub,
};

/* ---------- area names, as the plant team says them: lib/layout.ts ---------- */
export const areaName = areaLabel;
export const unitCode = (unit: string) => (/liquef/i.test(unit) ? "L" : /inject/i.test(unit) ? "F" : "C");
/** Where an instrument is pinned on its site's plant model; null when the model places it round its area. */
export const posOf = (i: Pick<Instrument, "pos_x" | "pos_y" | "pos_z">): [number, number, number] | null =>
  i.pos_x === null || i.pos_x === undefined ? null : [i.pos_x, i.pos_y ?? 0, i.pos_z ?? 0];
/** The register as the location picker draws it. */
export const placedOf = (i: Instrument) => ({ id: i.id, tag: i.tag, site: i.site_id, unit: unitCode(i.unit), area: i.area, pos: posOf(i) });
