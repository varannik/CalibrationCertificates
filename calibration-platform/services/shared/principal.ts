/** Who is calling, as the pre-token function put it into the access token. */
export interface Principal {
  sub: string;
  roles: string[];
  sites: string[];
}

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
  return {
    sub: String(claims.sub),
    roles: split(claims.app_roles).filter((r): r is Role => (ROLES as readonly string[]).includes(r)),
    sites: split(claims.app_sites),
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
