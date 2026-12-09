import type { PreTokenGenerationV2TriggerHandler } from "aws-lambda";
import { ADMIN_GROUP, ROLES, mapAppRoles, parseMultiValue } from "../shared/principal";
import { allSites } from "../shared/sites";

/**
 * Cognito pre-token generation (V2): turns Entra app roles (custom:app_roles) and Cognito groups into two claims,
 * app_roles and app_sites, in both the ID and the access token, plus app_admin for a super admin. The API and Verified Permissions read only these.
 * A super admin holds every role at every site, whatever their own groups say; those apply again if they stop being one.
 * app_name and app_email go into the access token too, so the history can show who did what; access never depends on them.
 */
export const handler: PreTokenGenerationV2TriggerHandler = async (event) => {
  const values = [
    ...parseMultiValue(event.request.userAttributes["custom:app_roles"]),
    ...(event.request.groupConfiguration?.groupsToOverride ?? []),
  ];
  // a super admin comes only from the Cognito group `make admin` sets, never from an Entra app role
  const admin = (event.request.groupConfiguration?.groupsToOverride ?? []).includes(ADMIN_GROUP);
  // and can do whatever anyone can: every role at every site. The four-eyes rules still apply to them as a person
  const { roles, sites } = admin ? { roles: [...ROLES], sites: allSites() } : mapAppRoles(values, allSites());
  const claims = { app_roles: roles.join(" "), app_sites: sites.join(" "), ...(admin ? { app_admin: "true" } : {}) };
  const a = event.request.userAttributes;
  const name = (a.name || [a.given_name, a.family_name].filter(Boolean).join(" ")).trim();
  const person = { ...(name ? { app_name: name } : {}), ...(a.email ? { app_email: a.email } : {}) };

  event.response = {
    claimsAndScopeOverrideDetails: {
      idTokenGeneration: { claimsToAddOrOverride: claims },
      accessTokenGeneration: { claimsToAddOrOverride: { ...claims, ...person } },
    },
  };
  return event;
};
