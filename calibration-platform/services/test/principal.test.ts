import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapAppRoles, parseMultiValue, principalFromClaims } from "../shared/principal";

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
});
