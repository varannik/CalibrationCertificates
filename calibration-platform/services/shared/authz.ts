import { IsAuthorizedCommand, VerifiedPermissionsClient, type EntityItem } from "@aws-sdk/client-verifiedpermissions";
import type { Principal } from "./principal";

/** Actions and resource types from authz/schema.json. */
export type Action =
  | "Read" | "Export" | "RecordCalibration" | "UploadCertificate" | "EditDetails" | "RequestReplacement"
  | "ApproveReplacement" | "ChangeInterval" | "DecideRecommendation" | "SetAuditDate" | "RejectReplacement" | "ReviewCalibration";
export type ResourceType = "Site" | "Instrument" | "CertificateVersion" | "Recommendation" | "CalibrationReview";

export interface Resource {
  type: ResourceType;
  id: string;
  site: string;
  /** CertificateVersion only: the Cognito subject who uploaded the file. */
  uploadedBy?: string;
  /** CalibrationReview only: the Cognito subject who recorded the adjusted or failed calibration. */
  recordedBy?: string;
}

const NS = "Calibration";
const client = new VerifiedPermissionsClient({});

export class Forbidden extends Error {
  constructor(action: Action) {
    super(`Not allowed: ${action}`);
    this.name = "Forbidden";
  }
}

function entities(who: Principal, res: Resource): EntityItem[] {
  const user = (sub: string): EntityItem => ({
    identifier: { entityType: `${NS}::User`, entityId: sub },
    attributes: sub === who.sub ? { sites: { set: who.sites.map((s) => ({ string: s })) } } : { sites: { set: [] } },
    parents: sub === who.sub ? who.roles.map((r) => ({ entityType: `${NS}::Role`, entityId: r })) : [],
  });
  const resource: EntityItem = {
    identifier: { entityType: `${NS}::${res.type}`, entityId: res.id },
    attributes: {
      site: { string: res.site },
      ...(res.type === "CertificateVersion" ? { uploadedBy: { entityIdentifier: { entityType: `${NS}::User`, entityId: res.uploadedBy ?? "unknown" } } } : {}),
      ...(res.type === "CalibrationReview" ? { recordedBy: { entityIdentifier: { entityType: `${NS}::User`, entityId: res.recordedBy ?? "unknown" } } } : {}),
    },
  };
  const list = [user(who.sub), resource];
  for (const other of new Set([res.uploadedBy, res.recordedBy])) if (other && other !== who.sub) list.push(user(other));
  return list;
}

/** Asks Verified Permissions; throws Forbidden on deny. Row-level security in the database is the second check. */
export async function authorize(who: Principal, action: Action, res: Resource): Promise<void> {
  const out = await client.send(
    new IsAuthorizedCommand({
      policyStoreId: process.env.POLICY_STORE_ID,
      principal: { entityType: `${NS}::User`, entityId: who.sub },
      action: { actionType: `${NS}::Action`, actionId: action },
      resource: { entityType: `${NS}::${res.type}`, entityId: res.id },
      entities: { entityList: entities(who, res) },
    }),
  );
  if (out.decision !== "ALLOW") throw new Forbidden(action);
}
