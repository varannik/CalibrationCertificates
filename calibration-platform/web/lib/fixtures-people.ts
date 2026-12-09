/**
 * Development only (make web-demo): the People API in memory, with the same rules as services/api/people.ts and
 * Cedar policies 12 and 13: only super admins, never against themselves or another super admin for risky actions, a log-in within 15
 * minutes before disable, delete or an authenticator reset, and delete only after disable with the email typed out.
 * Imported only by lib/fixtures.ts, which the production build leaves out.
 */
import { addDaysIso, todayIso, type AccessAction, type AccessEvent, type Change, type Person, type Role } from "./calib";

export interface FixtureWho { sub: string; roles: Role[]; sites: string[]; admin?: true; authTime?: number }

interface Account {
  id: string; sub: string; email: string; name: string | null; cognitoStatus: "CONFIRMED" | "FORCE_CHANGE_PASSWORD"; enabled: boolean;
  role: Role | null; sites: "all" | string[]; admin: boolean; createdAt: string; changedAt: string; lastSeen: string | null;
}

const SITES = ["holcim", "fujairah"];
const ROLES: Role[] = ["viewer", "technician", "quality", "manager"];
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const iso = (day: string, hm = "09:00") => new Date(`${day}T${hm}:00+04:00`).toISOString();

function seed() {
  const d = (n: number) => addDaysIso(todayIso(), n);
  const a = (id: string, email: string, name: string | null, role: Role | null, sites: "all" | string[], extra: Partial<Account> = {}): Account => ({
    id: `0000${id}-0000-4000-8000-000000000000`.slice(-36), sub: id, email, name, cognitoStatus: "CONFIRMED", enabled: true,
    role, sites, admin: false, createdAt: iso(d(-60)), changedAt: iso(d(-30)), lastSeen: iso(d(-1), "16:20"), ...extra,
  });
  const accounts: Account[] = [
    a("u_admin", "lina.h@example.com", "Lina H.", "manager", "all", { admin: true, lastSeen: iso(d(0), "08:05") }),
    a("u_admin2", "sara.p@example.com", "Sara P.", "quality", ["holcim"], { admin: true, lastSeen: iso(d(-1), "09:45") }),
    a("u_quality", "aisha.k@example.com", "Aisha K.", "quality", ["holcim"], { lastSeen: iso(d(0), "07:40") }),
    a("u_quality2", "daniel.r@example.com", "Daniel R.", "quality", ["fujairah"]),
    a("u_tech", "ravi.m@example.com", "Ravi M.", "technician", ["fujairah", "holcim"], { lastSeen: iso(d(-3), "11:10") }),
    a("u_viewer", "mariam.a@example.com", "Mariam A.", "viewer", "all", { lastSeen: iso(d(-12), "10:00") }),
    a("u_manager", "omar.s@example.com", "Omar S.", "manager", "all", { lastSeen: iso(d(-2), "13:30") }),
    a("u_new", "noura.b@example.com", "Noura B.", "technician", ["holcim"], { cognitoStatus: "FORCE_CHANGE_PASSWORD", createdAt: iso(d(-2), "10:15"), changedAt: iso(d(-2), "10:15"), lastSeen: null }),
    a("u_late", "james.t@example.com", null, "viewer", ["fujairah"], { cognitoStatus: "FORCE_CHANGE_PASSWORD", createdAt: iso(d(-12), "15:00"), changedAt: iso(d(-12), "15:00"), lastSeen: null }),
    a("u_gone", "khalid.n@example.com", "Khalid N.", "technician", ["holcim"], { enabled: false, changedAt: iso(d(-5), "12:00"), lastSeen: iso(d(-40), "09:30") }),
  ];
  let n = 0;
  const ev = (day: string, hm: string, target: Account, action: AccessAction, changes: Change[]): AccessEvent =>
    ({ id: ++n, occurred_at: iso(day, hm), actor: "u_admin", actor_name: "Lina H.", target_sub: target.sub, target_email: target.email, action, changes });
  const by = (sub: string) => accounts.find((x) => x.sub === sub)!;
  const events: AccessEvent[] = [
    ev(d(-12), "15:00", by("u_late"), "invite", [{ field: "role", to: "viewer" }, { field: "sites", to: "fujairah" }, { field: "delivery", to: "email" }]),
    ev(d(-9), "09:12", by("u_tech"), "change_access", [{ field: "sites", from: "holcim", to: "fujairah, holcim" }]),
    ev(d(-5), "12:00", by("u_gone"), "disable", [{ field: "account", from: "enabled", to: "disabled" }]),
    ev(d(-2), "10:15", by("u_new"), "invite", [{ field: "role", to: "technician" }, { field: "sites", to: "holcim" }, { field: "delivery", to: "manual" }]),
  ].reverse();
  return { accounts, events, next: n };
}

const g = globalThis as unknown as { __calibPeople?: ReturnType<typeof seed> };
const db = () => (g.__calibPeople ??= seed());

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const no = (action: string) => json(403, { message: `Not allowed: ${action}` });

function password() {
  for (;;) {
    const c = Array.from({ length: 16 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
    const p = [0, 4, 8, 12].map((i) => c.slice(i, i + 4).join("")).join("-");
    if (/[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)) return p;
  }
}

function view(a: Account, who: FixtureWho): Person {
  const expired = a.cognitoStatus === "FORCE_CHANGE_PASSWORD" && Date.now() - Date.parse(a.changedAt) > 7 * 86_400_000;
  return {
    id: a.id, sub: a.sub, email: a.email, name: a.name,
    status: !a.enabled ? "disabled" : a.cognitoStatus === "FORCE_CHANGE_PASSWORD" ? (expired ? "expired" : "invited") : "active",
    enabled: a.enabled, role: a.role, sites: a.sites, admin: a.admin, you: a.sub === who.sub, external: false,
    createdAt: a.createdAt, changedAt: a.changedAt, lastSeen: a.lastSeen,
  };
}

const sitesText = (s: "all" | string[] | null) => (s === null ? null : s === "all" ? "all" : s.join(", ") || null);

function readAccess(body: Record<string, unknown>): { role: Role; sites: "all" | string[] } | string {
  if (!ROLES.includes(body.role as Role)) return `role must be one of ${ROLES.join(", ")}`;
  if (body.sites === "all") return { role: body.role as Role, sites: "all" };
  if (!Array.isArray(body.sites) || !body.sites.length) return "Choose at least one site";
  const list = [...new Set(body.sites.map(String))];
  const unknown = list.filter((s) => !SITES.includes(s));
  if (unknown.length) return `Unknown site: ${unknown.join(", ")}`;
  return { role: body.role as Role, sites: list.sort() };
}

/** Handles /v1/people routes; null for any other path. */
export function peopleFixture(method: string, url: URL, body: Record<string, unknown>, who: FixtureWho): Response | null {
  if (!url.pathname.startsWith("/v1/people")) return null;
  const s = db();
  const recent = typeof who.authTime === "number" && Date.now() / 1000 - who.authTime <= 15 * 60;
  const relogin = () => json(403, { message: "For this, log in again first. It confirms it's you: your last log-in was more than 15 minutes ago.", code: "recent_sign_in" });
  const record = (a: Account, action: AccessAction, changes: Change[]) => {
    s.events.unshift({ id: ++s.next, occurred_at: new Date().toISOString(), actor: who.sub, actor_name: "Lina H.", target_sub: a.sub, target_email: a.email, action, changes });
    a.changedAt = new Date().toISOString();
  };
  const ok = (a: Account, extra: Record<string, unknown> = {}) => json(200, { person: view(a, who), ...extra });

  if (method === "GET" && url.pathname === "/v1/people") {
    if (!who.admin) return no("ListPeople");
    return json(200, { people: s.accounts.map((a) => view(a, who)).sort((x, y) => x.email.localeCompare(y.email)), sites: SITES, emailFrom: "no-reply@verificationemail.com" });
  }
  if (method === "GET" && url.pathname === "/v1/people/activity") {
    if (!who.admin) return no("ReadAccessLog");
    const email = url.searchParams.get("email");
    return json(200, { events: s.events.filter((e) => !email || e.target_email === email).slice(0, Number(url.searchParams.get("limit")) || 200) });
  }
  if (method === "POST" && url.pathname === "/v1/people") {
    if (!who.admin) return no("InvitePerson");
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^\s@"\\]+@[^\s@"\\]+\.[^\s@"\\]+$/.test(email)) return json(400, { message: "Enter a valid email address" });
    if (s.accounts.some((a) => a.email === email)) return json(409, { message: "That email is already on the platform" });
    const access = readAccess(body);
    if (typeof access === "string") return json(400, { message: access });
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const a: Account = { id, sub: id, email, name: String(body.name ?? "").trim() || null, cognitoStatus: "FORCE_CHANGE_PASSWORD", enabled: true, ...access, admin: false, createdAt: now, changedAt: now, lastSeen: null };
    s.accounts.push(a);
    const how = body.delivery === "manual" ? "manual" : "email";
    record(a, "invite", [{ field: "role", to: access.role }, { field: "sites", to: sitesText(access.sites) }, { field: "delivery", to: how }]);
    return json(201, { person: view(a, who), ...(how === "manual" ? { password: password() } : {}), emailFrom: "no-reply@verificationemail.com" });
  }

  const m = /^\/v1\/people\/(?<id>[\w.@+-]{1,128})\/(?<op>access|password|authenticator|sign-out|disable|enable|delete)$/.exec(url.pathname)?.groups;
  if (!m) return json(404, { message: "No such route" });
  const a = s.accounts.find((x) => x.id === m.id);
  if (!a) return json(404, { message: "No such person in this environment" });
  const self = a.sub === who.sub;
  const ACTION: Record<string, string> = { access: "ChangeAccess", password: "ResetPassword", authenticator: "ResetAuthenticator", "sign-out": "SignOutPerson", disable: "DisablePerson", enable: "EnablePerson", delete: "DeletePerson" };
  if (!who.admin || ((self || a.admin) && m.op !== "access" && m.op !== "enable")) return no(ACTION[m.op]);
  if (["authenticator", "disable", "delete"].includes(m.op) && !recent) return relogin();

  switch (m.op) {
    case "access": {
      if (method !== "PUT") break;
      const access = readAccess(body);
      if (typeof access === "string") return json(400, { message: access });
      const changes: Change[] = [
        { field: "role", from: a.role, to: access.role },
        { field: "sites", from: sitesText(a.sites), to: sitesText(access.sites) },
      ].filter((c) => c.from !== c.to);
      const end = body.signOut === true && !self;
      if (end) changes.push({ field: "sessions", to: "ended" });
      if (changes.length) { a.role = access.role; a.sites = access.sites; record(a, "change_access", changes); }
      return ok(a);
    }
    case "password": {
      if (!a.enabled) return json(409, { message: "Enable the account first." });
      const how = body.delivery === "manual" ? "manual" : "email";
      a.cognitoStatus = "FORCE_CHANGE_PASSWORD";
      record(a, "new_password", [{ field: "delivery", to: how }]);
      return ok(a, { ...(how === "manual" ? { password: password() } : {}), emailFrom: "no-reply@verificationemail.com" });
    }
    case "authenticator": { // as in the API: a fresh account (new id), same email, role and sites
      if (!a.enabled) return json(409, { message: "Enable the account first." });
      if (a.cognitoStatus === "FORCE_CHANGE_PASSWORD") return json(409, { message: "They haven't set up an authenticator yet; they do it at first log-in. Give them a new temporary password instead." });
      if (a.sub === "u_tech") return json(409, { message: `${a.email} has 1 replacement they uploaded waiting for approval. A fresh account counts as a different person for the four-eyes rule, so another quality engineer should decide those first.` });
      const how = body.delivery === "manual" ? "manual" : "email";
      const id = crypto.randomUUID();
      Object.assign(a, { id, sub: id, cognitoStatus: "FORCE_CHANGE_PASSWORD", createdAt: new Date().toISOString(), lastSeen: null });
      record(a, "reset_authenticator", [
        { field: "authenticator", from: "lost", to: "new one at next log-in" },
        { field: "account", from: "previous account", to: "new account, same email, role and sites" },
        { field: "delivery", to: how },
      ]);
      return ok(a, { ...(how === "manual" ? { password: password() } : {}), emailFrom: "no-reply@verificationemail.com" });
    }
    case "sign-out":
      record(a, "sign_out", [{ field: "sessions", to: "ended" }]);
      return ok(a);
    case "disable":
      if (a.enabled) { a.enabled = false; record(a, "disable", [{ field: "account", from: "enabled", to: "disabled" }]); }
      return ok(a);
    case "enable":
      if (!a.enabled) { a.enabled = true; record(a, "enable", [{ field: "account", from: "disabled", to: "enabled" }]); }
      return ok(a);
    case "delete":
      if (a.enabled) return json(409, { message: "Disable the account before deleting it." });
      if (String(body.confirm ?? "").trim().toLowerCase() !== a.email) return json(400, { message: "Type the person's email exactly to confirm." });
      record(a, "delete", [{ field: "account", from: "disabled", to: "deleted" }, { field: "role", from: a.role, to: null }, { field: "sites", from: sitesText(a.sites), to: null }]);
      s.accounts.splice(s.accounts.indexOf(a), 1);
      return json(200, { deleted: true });
  }
  return json(404, { message: "No such route" });
}
