/** Who is calling, as the pre-token function put it into the access token. */
export interface Principal {
  sub: string;
  roles: string[];
  sites: string[];
  /** For the history's display names only; never used to decide access. */
  name?: string;
  email?: string;
  /** One of the environment's super admins, up to three (Cognito group calib.admin, set only with `make admin`): manages
   *  people, and the pre-token function gives them every role at every site. */
  admin?: true;
  /** When the person last entered their password and code (seconds since 1970): risky People actions need it recent. */
  authTime?: number;
}

/** The Cognito group that makes an account a super admin. Only `make admin` puts anyone in it, and at most three. */
export const ADMIN_GROUP = "calib.admin";

export const ROLES = ["viewer", "technician", "quality", "manager"] as const;
export type Role = (typeof ROLES)[number];

const split = (v: unknown) =>
  String(v ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Reads the claims API Gateway passes from a validated JWT. Missing claims mean no roles and no sites. */
export function principalFromClaims(claims: Record<string, unknown> | undefined): Principal {
  if (!claims?.sub) throw new Error("No subject in token");
  const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
  const name = text(claims.app_name, 120), email = text(claims.app_email, 200);
  const authTime = Number(claims.auth_time);
  return {
    sub: String(claims.sub),
    roles: split(claims.app_roles).filter((r): r is Role => (ROLES as readonly string[]).includes(r)),
    sites: split(claims.app_sites),
    ...(name ? { name } : {}),
    ...(email ? { email } : {}),
    ...(String(claims.app_admin) === "true" ? { admin: true as const } : {}),
    ...(Number.isFinite(authTime) && authTime > 0 ? { authTime } : {}),
  };
}

/**
 * Turns Entra app roles or Cognito group names into roles and sites. Values look like "calib.role.quality" and
 * "calib.site.holcim"; "calib.site.all" grants every configured site. Anything else is ignored.
 */
export function mapAppRoles(values: string[], allSites: string[]): { roles: Role[]; sites: string[] } {
  const roles = new Set<Role>();
  const sites = new Set<string>();
  for (const raw of values) {
    const v = raw.trim().toLowerCase();
    const role = /^calib\.role\.([a-z]+)$/.exec(v)?.[1];
    if (role && (ROLES as readonly string[]).includes(role)) roles.add(role as Role);
    const site = /^calib\.site\.([a-z0-9-]+)$/.exec(v)?.[1];
    if (site === "all") allSites.forEach((s) => sites.add(s));
    else if (site && allSites.includes(site)) sites.add(site);
  }
  return { roles: [...roles].sort(), sites: [...sites].sort() };
}

/** SAML multi-value attributes arrive in Cognito as "[a, b, c]". */
export function parseMultiValue(attr: string | undefined): string[] {
  if (!attr) return [];
  return attr
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
