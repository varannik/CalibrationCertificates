import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  RECENT_SIGN_IN_SECONDS, accessOf, groupPlan, groupsFor, parseAccess, parseEmail, parseUsername, signedInRecently, sitesText, statusOf,
  temporaryPassword,
} from "../shared/people";

const SITES = ["holcim", "fujairah"];

describe("People page rules", () => {
  it("makes temporary passwords that are easy to read out and meet the pool's policy", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const p = temporaryPassword();
      assert.match(p, /^[A-HJ-NP-Za-km-z2-9]{4}(-[A-HJ-NP-Za-km-z2-9]{4}){3}$/);
      assert.ok(/[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && p.length >= 14, p);
      seen.add(p);
    }
    assert.equal(seen.size, 300);
  });

  it("accepts one known role and known sites, or all", () => {
    assert.deepEqual(parseAccess({ role: "quality", sites: ["holcim", "holcim"] }, SITES), { role: "quality", sites: ["holcim"] });
    assert.deepEqual(parseAccess({ role: "viewer", sites: "all" }, SITES), { role: "viewer", sites: "all" });
    assert.throws(() => parseAccess({ role: "admin", sites: "all" }, SITES), /role must be one of/);
    assert.throws(() => parseAccess({ role: "viewer", sites: [] }, SITES), /at least one site/);
    assert.throws(() => parseAccess({ role: "viewer", sites: ["mars"] }, SITES), /Unknown site: mars/);
  });

  it("checks emails and Cognito usernames before they reach Cognito", () => {
    assert.equal(parseEmail("  Aisha@Example.COM "), "aisha@example.com");
    for (const bad of ["", "aisha", "a b@example.com", 'a"@example.com', "a@b", 42]) assert.throws(() => parseEmail(bad), /valid email/);
    assert.equal(parseUsername("2b7f1e0c-4d2a-4c1e-9f3a-0e6b8d5c7a91"), "2b7f1e0c-4d2a-4c1e-9f3a-0e6b8d5c7a91");
    assert.equal(parseUsername("EntraID_abc.def"), "EntraID_abc.def");
    for (const bad of [undefined, "", "a/b", "a b", "x".repeat(129)]) assert.throws(() => parseUsername(bad), /Unknown person/);
  });

  it("turns access into groups and back", () => {
    assert.deepEqual(groupsFor({ role: "technician", sites: ["fujairah", "holcim"] }), ["calib.role.technician", "calib.site.fujairah", "calib.site.holcim"]);
    assert.deepEqual(groupsFor({ role: "manager", sites: "all" }), ["calib.role.manager", "calib.site.all"]);
    assert.deepEqual(accessOf(["calib.site.holcim", "calib.role.quality", "calib.admin", "other"]), { role: "quality", sites: ["holcim"], admin: true });
    assert.deepEqual(accessOf(["calib.site.all", "calib.site.holcim"]), { role: null, sites: "all", admin: false });
    assert.equal(sitesText("all"), "all");
    assert.equal(sitesText(["fujairah", "holcim"]), "fujairah, holcim");
    assert.equal(sitesText([]), null);
  });

  it("changes role and site groups exactly and never touches the super admin group", () => {
    const current = ["calib.admin", "calib.role.viewer", "calib.site.holcim", "unrelated"];
    assert.deepEqual(groupPlan(current, ["calib.role.manager", "calib.site.all"]), {
      add: ["calib.role.manager", "calib.site.all"],
      remove: ["calib.role.viewer", "calib.site.holcim"],
    });
    assert.deepEqual(groupPlan(["calib.role.viewer", "calib.site.holcim"], ["calib.role.viewer", "calib.site.holcim"]), { add: [], remove: [] });
  });

  it("names each account state, with invites expiring after 7 days", () => {
    const now = new Date("2026-12-08T10:00:00Z");
    const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
    assert.equal(statusOf({ enabled: true, cognitoStatus: "CONFIRMED", modifiedAt: ago(30) }, now), "active");
    assert.equal(statusOf({ enabled: true, cognitoStatus: "FORCE_CHANGE_PASSWORD", modifiedAt: ago(6.9) }, now), "invited");
    assert.equal(statusOf({ enabled: true, cognitoStatus: "FORCE_CHANGE_PASSWORD", modifiedAt: ago(7.1) }, now), "expired");
    assert.equal(statusOf({ enabled: false, cognitoStatus: "CONFIRMED", modifiedAt: null }, now), "disabled");
    assert.equal(statusOf({ enabled: true, cognitoStatus: "RESET_REQUIRED", modifiedAt: null }, now), "reset");
    assert.equal(statusOf({ enabled: true, cognitoStatus: "EXTERNAL_PROVIDER", modifiedAt: null }, now), "external");
  });

  it("asks for a log-in within the last 15 minutes before risky changes", () => {
    const now = Date.parse("2026-12-08T10:00:00Z");
    const who = (minutesAgo?: number) => ({ sub: "s", roles: [], sites: [], ...(minutesAgo === undefined ? {} : { authTime: now / 1000 - minutesAgo * 60 }) });
    assert.equal(signedInRecently(who(2), now), true);
    assert.equal(signedInRecently(who(RECENT_SIGN_IN_SECONDS / 60), now), true);
    assert.equal(signedInRecently(who(16), now), false);
    assert.equal(signedInRecently(who(), now), false);
  });
});
