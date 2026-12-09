import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapAppRoles, parseMultiValue, principalFromClaims } from "../shared/principal";
import { handler as preToken } from "../workers/pre-token";

describe("role and site mapping", () => {
  const sites = ["holcim", "fujairah"];

  it("reads Entra app roles in Cognito's multi-value format", () => {
    assert.deepEqual(parseMultiValue("[calib.role.quality, calib.site.holcim]"), ["calib.role.quality", "calib.site.holcim"]);
  });

  it("maps roles and sites, expanding 'all' and ignoring unknown values", () => {
    assert.deepEqual(mapAppRoles(["calib.role.quality", "calib.site.all", "calib.role.admin", "other"], sites), {
      roles: ["quality"],
      sites: ["fujairah", "holcim"],
    });
    assert.deepEqual(mapAppRoles(["calib.site.mars"], sites), { roles: [], sites: [] });
  });

  it("builds the principal from token claims", () => {
    assert.deepEqual(principalFromClaims({ sub: "abc", app_roles: "technician", app_sites: "holcim" }), {
      sub: "abc",
      roles: ["technician"],
      sites: ["holcim"],
    });
    assert.throws(() => principalFromClaims({}));
  });

  it("carries the display name and email when the token has them", () => {
    const who = principalFromClaims({ sub: "abc", app_roles: "quality", app_sites: "holcim", app_name: " Aisha K. ", app_email: "aisha@example.com" });
    assert.equal(who.name, "Aisha K.");
    assert.equal(who.email, "aisha@example.com");
  });

  it("marks the super admin only from the app_admin claim, and keeps the log-in time", () => {
    const admin = principalFromClaims({ sub: "abc", app_roles: "", app_sites: "", app_admin: "true", auth_time: 1765180800 });
    assert.equal(admin.admin, true);
    assert.equal(admin.authTime, 1765180800);
    assert.deepEqual(admin.roles, []);
    for (const v of [undefined, "false", "yes"]) assert.equal(principalFromClaims({ sub: "abc", app_admin: v }).admin, undefined);
    assert.equal(principalFromClaims({ sub: "abc", auth_time: "soon" }).authTime, undefined);
  });
});

describe("pre-token claims", () => {
  const run = async (groups: string[], roles?: string) => {
    process.env.SITES = "holcim,fujairah";
    const event = {
      request: { userAttributes: { email: "a@example.com", ...(roles ? { "custom:app_roles": roles } : {}) }, groupConfiguration: { groupsToOverride: groups } },
      response: {},
    };
    const out = await (preToken as unknown as (e: unknown) => Promise<typeof event & { response: { claimsAndScopeOverrideDetails: { accessTokenGeneration: { claimsToAddOrOverride: Record<string, string> } } } }>)(event);
    return out.response.claimsAndScopeOverrideDetails.accessTokenGeneration.claimsToAddOrOverride;
  };

  it("gives the calib.admin group app_admin and every role at every site, whatever their own role and sites", async () => {
    for (const groups of [["calib.admin", "calib.role.viewer", "calib.site.holcim"], ["calib.admin"]]) {
      const claims = await run(groups);
      assert.equal(claims.app_admin, "true");
      assert.equal(claims.app_roles, "viewer technician quality manager");
      assert.equal(claims.app_sites, "holcim fujairah");
    }
  });

  it("leaves everyone else with their own role and sites", async () => {
    const claims = await run(["calib.role.quality", "calib.site.holcim"]);
    assert.equal(claims.app_roles, "quality");
    assert.equal(claims.app_sites, "holcim");
  });

  it("never makes a super admin from an Entra app role or for anyone else", async () => {
    assert.equal((await run(["calib.role.manager", "calib.site.all"])).app_admin, undefined);
    assert.equal((await run([], "[calib.admin, calib.role.viewer]")).app_admin, undefined);
  });
});
