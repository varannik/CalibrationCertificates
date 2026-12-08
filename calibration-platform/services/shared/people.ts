import { randomInt } from "node:crypto";
import { badRequest } from "./http";
import { TEMPORARY_PASSWORD_DAYS } from "./invite-email";
import { ADMIN_GROUP, ROLES, type Principal, type Role } from "./principal";

/**
 * The rules behind the People page, kept free of AWS calls so they can be tested: temporary passwords, a person's
 * access as Cognito groups, their status, and the checks on what the super admin sends.
 */
export const ROLE_PREFIX = "calib.role.";
export const SITE_PREFIX = "calib.site.";

/** Risky actions (disable, delete, reset an authenticator) need a log-in within this many seconds. */
export const RECENT_SIGN_IN_SECONDS = 15 * 60;

// no quotes or backslashes: the address also goes into a Cognito ListUsers filter
const EMAIL = /^[^\s@"\\]+@[^\s@"\\]+\.[^\s@"\\]+$/;
/** Cognito usernames here are UUIDs; Entra people arrive as "EntraID_<id>". Nothing else reaches a Cognito call. */
const USERNAME = /^[\w.@+-]{1,128}$/;

// letters and digits that can't be misread (no 0/O, 1/l/I); the hyphens are the pool's required symbol
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/** A temporary password easy to read out: four groups of four, such as Rk7m-Qx2P-hT9w-Ln4c. */
export function temporaryPassword(): string {
  for (;;) {
    const c = Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)]);
    const p = [0, 4, 8, 12].map((i) => c.slice(i, i + 4).join("")).join("-");
    if (/[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)) return p;
  }
}

export interface Access {
  role: Role;
  /** "all" is every site, including any added later; otherwise a list of site ids. */
  sites: "all" | string[];
}

export function parseEmail(v: unknown): string {
  const email = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 200) throw badRequest("Enter a valid email address");
  return email;
}

export function parseUsername(v: string | undefined): string {
  if (!v || !USERNAME.test(v)) throw badRequest("Unknown person");
  return v;
}

/** One role and at least one site, all of them known to this environment. */
export function parseAccess(body: Record<string, unknown>, allSites: string[]): Access {
  const role = body.role;
  if (typeof role !== "string" || !(ROLES as readonly string[]).includes(role)) throw badRequest(`role must be one of ${ROLES.join(", ")}`);
  const sites = body.sites;
  if (sites === "all") return { role: role as Role, sites: "all" };
  if (!Array.isArray(sites) || sites.length === 0) throw badRequest("Choose at least one site");
  const list = [...new Set(sites.map(String))];
  const unknown = list.filter((s) => !allSites.includes(s));
  if (unknown.length) throw badRequest(`Unknown site: ${unknown.join(", ")}`);
  // every site ticked is the same as "all" today, but not when a site is added: keep what was chosen
  return { role: role as Role, sites: list.sort() };
}

/** The Cognito groups that carry an access choice. */
export function groupsFor(a: Access): string[] {
  return [ROLE_PREFIX + a.role, ...(a.sites === "all" ? [SITE_PREFIX + "all"] : a.sites.map((s) => SITE_PREFIX + s))];
}

/** Reads role, sites and the super admin flag back from a person's groups. */
export function accessOf(groups: string[]): { role: Role | null; sites: "all" | string[]; admin: boolean } {
  const roles = groups.filter((g) => g.startsWith(ROLE_PREFIX)).map((g) => g.slice(ROLE_PREFIX.length)).filter((r): r is Role => (ROLES as readonly string[]).includes(r));
  const sites = groups.filter((g) => g.startsWith(SITE_PREFIX)).map((g) => g.slice(SITE_PREFIX.length));
  return { role: roles.sort()[0] ?? null, sites: sites.includes("all") ? "all" : sites.sort(), admin: groups.includes(ADMIN_GROUP) };
}

/** Which role and site groups to add and remove. The super admin group is never touched here: only `make admin` sets it. */
export function groupPlan(current: string[], want: string[]): { add: string[]; remove: string[] } {
  const managed = (g: string) => g.startsWith(ROLE_PREFIX) || g.startsWith(SITE_PREFIX);
  return {
    add: want.filter((g) => !current.includes(g)),
    remove: current.filter((g) => managed(g) && !want.includes(g)),
  };
}

export const sitesText = (sites: "all" | string[] | null) => (sites === null ? null : sites === "all" ? "all" : sites.join(", ") || null);

export type Status = "active" | "invited" | "expired" | "disabled" | "reset" | "external";

/** How the People page names an account's state. An invite expires 7 days after its temporary password was set. */
export function statusOf(u: { enabled: boolean; cognitoStatus: string; modifiedAt: Date | null }, now = new Date()): Status {
  if (!u.enabled) return "disabled";
  switch (u.cognitoStatus) {
    case "FORCE_CHANGE_PASSWORD":
      return u.modifiedAt && now.getTime() - u.modifiedAt.getTime() > TEMPORARY_PASSWORD_DAYS * 86_400_000 ? "expired" : "invited";
    case "RESET_REQUIRED":
      return "reset";
    case "EXTERNAL_PROVIDER":
      return "external";
    default:
      return "active";
  }
}

/** True when the person entered their password and code within the last 15 minutes. */
export function signedInRecently(who: Principal, now = Date.now()): boolean {
  return typeof who.authTime === "number" && now / 1000 - who.authTime <= RECENT_SIGN_IN_SECONDS;
}
