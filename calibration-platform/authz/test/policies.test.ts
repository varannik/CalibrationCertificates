import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cedar, policies, schema } from "../cedar";
import type { Entities } from "@cedar-policy/cedar-wasm/nodejs";

type Res =
  | { type: "Site" | "Instrument" | "CertificateVersion" | "Recommendation" | "CalibrationReview"; site: string; uploadedBy?: string; recordedBy?: string; user?: undefined }
  | { type: "Person"; user: string; admin?: boolean; site?: undefined; uploadedBy?: undefined; recordedBy?: undefined }
  | { type: "Directory"; site?: undefined; uploadedBy?: undefined; recordedBy?: undefined; user?: undefined };

function decide(user: { id: string; roles: string[]; sites: string[]; admin?: boolean }, action: string, res: Res) {
  const resourceUid = { type: `Calibration::${res.type}`, id: "r1" };
  const entities: Entities = [
    { uid: { type: "Calibration::User", id: user.id }, attrs: { sites: user.sites }, parents: [...user.roles, ...(user.admin ? ["admin"] : [])].map((r) => ({ type: "Calibration::Role", id: r })) },
    ...["viewer", "technician", "quality", "manager", "admin"].map((r) => ({ uid: { type: "Calibration::Role", id: r }, attrs: {}, parents: [] })),
    {
      uid: resourceUid,
      attrs: res.type === "CertificateVersion" ? { site: res.site, uploadedBy: { __entity: { type: "Calibration::User", id: res.uploadedBy ?? "nobody" } } }
        : res.type === "CalibrationReview" ? { site: res.site, recordedBy: { __entity: { type: "Calibration::User", id: res.recordedBy ?? "nobody" } } }
        : res.type === "Person" ? { user: { __entity: { type: "Calibration::User", id: res.user } }, admin: res.admin ?? false }
        : res.type === "Directory" ? {}
        : { site: res.site },
      parents: [],
    },
  ];
  for (const other of [res.uploadedBy, res.recordedBy, res.user]) if (other && other !== user.id) entities.push({ uid: { type: "Calibration::User", id: other }, attrs: { sites: [] }, parents: [] });
  const answer = cedar.isAuthorized({
    principal: { type: "Calibration::User", id: user.id },
    action: { type: "Calibration::Action", id: action },
    resource: resourceUid,
    context: {},
    schema,
    validateRequest: true,
    policies: { staticPolicies: policies() },
    entities,
  });
  if (answer.type === "failure") throw new Error(answer.errors.map((e) => e.message).join("; "));
  return answer.response.decision;
}

const tech = { id: "tech", roles: ["technician"], sites: ["holcim"] };
const quality = { id: "qe", roles: ["quality"], sites: ["holcim"] };
const viewer = { id: "auditor", roles: ["viewer"], sites: ["holcim", "fujairah"] };
const manager = { id: "mgr", roles: ["manager"], sites: ["holcim"] };
const instrument = (site = "holcim"): Res => ({ type: "Instrument", site });

describe("Cedar policies", () => {
  it("lets everyone read their own sites only", () => {
    assert.equal(decide(viewer, "Read", instrument("fujairah")), "allow");
    assert.equal(decide(tech, "Read", instrument("fujairah")), "deny");
  });

  it("lets technicians record and upload at their site, not elsewhere", () => {
    assert.equal(decide(tech, "RecordCalibration", instrument()), "allow");
    assert.equal(decide(tech, "UploadCertificate", instrument()), "allow");
    assert.equal(decide(tech, "UploadCertificate", instrument("fujairah")), "deny");
    assert.equal(decide(viewer, "RecordCalibration", instrument()), "deny");
  });

  it("lets technicians and quality engineers add instruments to their own sites only", () => {
    const site = (s = "holcim"): Res => ({ type: "Site", site: s });
    assert.equal(decide(tech, "AddInstrument", site()), "allow");
    assert.equal(decide(quality, "AddInstrument", site()), "allow");
    assert.equal(decide(tech, "AddInstrument", site("fujairah")), "deny");
    assert.equal(decide(viewer, "AddInstrument", site()), "deny");
    assert.equal(decide(manager, "AddInstrument", site()), "deny");
  });

  it("keeps interval changes to quality engineers", () => {
    assert.equal(decide(quality, "ChangeInterval", instrument()), "allow");
    assert.equal(decide(tech, "ChangeInterval", instrument()), "deny");
  });

  it("enforces four eyes on certificate replacements", () => {
    const cert = (uploadedBy: string): Res => ({ type: "CertificateVersion", site: "holcim", uploadedBy });
    assert.equal(decide(quality, "ApproveReplacement", cert("tech")), "allow");
    assert.equal(decide(quality, "ApproveReplacement", cert("qe")), "deny");
    assert.equal(decide(tech, "ApproveReplacement", cert("someone")), "deny");
  });

  it("lets quality and managers decide on the audit recommendation", () => {
    const rec: Res = { type: "Recommendation", site: "holcim" };
    assert.equal(decide(manager, "DecideRecommendation", rec), "allow");
    assert.equal(decide(quality, "DecideRecommendation", rec), "allow");
    assert.equal(decide(tech, "DecideRecommendation", rec), "deny");
  });

  it("keeps the audit date to quality engineers and managers at their own site", () => {
    const site = (s = "holcim"): Res => ({ type: "Site", site: s });
    assert.equal(decide(quality, "SetAuditDate", site()), "allow");
    assert.equal(decide(manager, "SetAuditDate", site()), "allow");
    assert.equal(decide(quality, "SetAuditDate", site("fujairah")), "deny");
    assert.equal(decide(manager, "SetAuditDate", site("fujairah")), "deny");
    assert.equal(decide(tech, "SetAuditDate", site()), "deny");
    assert.equal(decide(viewer, "SetAuditDate", site()), "deny");
  });

  it("applies four eyes to rejecting a replacement", () => {
    const cert = (uploadedBy: string): Res => ({ type: "CertificateVersion", site: "holcim", uploadedBy });
    assert.equal(decide(quality, "RejectReplacement", cert("tech")), "allow");
    assert.equal(decide(quality, "RejectReplacement", cert("qe")), "deny");
    assert.equal(decide(tech, "RejectReplacement", cert("someone")), "deny");
  });

  it("has out-of-tolerance reviews closed by a quality engineer who did not record the calibration", () => {
    const review = (recordedBy: string, site = "holcim"): Res => ({ type: "CalibrationReview", site, recordedBy });
    assert.equal(decide(quality, "ReviewCalibration", review("tech")), "allow");
    assert.equal(decide(quality, "ReviewCalibration", review("qe")), "deny");
    assert.equal(decide(quality, "ReviewCalibration", review("tech", "fujairah")), "deny");
    assert.equal(decide(tech, "ReviewCalibration", review("someone")), "deny");
  });

  it("lets only super admins manage people", () => {
    const superAdmin = { id: "boss", roles: [], sites: [], admin: true };
    const people: Res = { type: "Directory" };
    const ravi: Res = { type: "Person", user: "tech" };
    for (const action of ["ListPeople", "InvitePerson", "ReadAccessLog"]) assert.equal(decide(superAdmin, action, people), "allow", action);
    for (const action of ["ChangeAccess", "ResetPassword", "ResetAuthenticator", "SignOutPerson", "DisablePerson", "EnablePerson", "DeletePerson"]) {
      assert.equal(decide(superAdmin, action, ravi), "allow", action);
    }
    const everyRole = { id: "all", roles: ["viewer", "technician", "quality", "manager"], sites: ["holcim", "fujairah"] };
    assert.equal(decide(everyRole, "ListPeople", people), "deny");
    assert.equal(decide(everyRole, "ChangeAccess", ravi), "deny");
    assert.equal(decide(manager, "InvitePerson", people), "deny");
  });

  it("keeps the super admin from locking themselves out, but lets them set their own role and sites", () => {
    const superAdmin = { id: "boss", roles: ["manager"], sites: ["holcim"], admin: true };
    const self: Res = { type: "Person", user: "boss" };
    for (const action of ["ResetPassword", "ResetAuthenticator", "SignOutPerson", "DisablePerson", "DeletePerson"]) {
      assert.equal(decide(superAdmin, action, self), "deny", action);
    }
    assert.equal(decide(superAdmin, "ChangeAccess", self), "allow");
  });

  it("keeps super admins from locking each other out, but lets them set each other's role and sites", () => {
    const superAdmin = { id: "boss", roles: ["viewer", "technician", "quality", "manager"], sites: ["holcim", "fujairah"], admin: true };
    const other: Res = { type: "Person", user: "boss2", admin: true };
    for (const action of ["ResetPassword", "ResetAuthenticator", "SignOutPerson", "DisablePerson", "DeletePerson"]) {
      assert.equal(decide(superAdmin, action, other), "deny", action);
    }
    for (const action of ["ChangeAccess", "EnablePerson"]) assert.equal(decide(superAdmin, action, other), "allow", action);
  });

  it("never allows deleting history or certificate versions", () => {
    const admin = { id: "all", roles: ["viewer", "technician", "quality", "manager"], sites: ["holcim"] };
    assert.equal(decide(admin, "DeleteEvent", instrument()), "deny");
    assert.equal(decide(admin, "DeleteCertificateVersion", { type: "CertificateVersion", site: "holcim", uploadedBy: "x" }), "deny");
  });
});
