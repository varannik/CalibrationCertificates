import type { PreTokenGenerationV2TriggerHandler } from "aws-lambda";
import { mapAppRoles, parseMultiValue } from "../shared/principal";
import { allSites } from "../shared/sites";

/**
 * Cognito pre-token generation (V2): turns Entra app roles (custom:app_roles) and Cognito groups into two claims,
 * app_roles and app_sites, in both the ID and the access token. The API and Verified Permissions read only these.
 * app_name and app_email go into the access token too, so the history can show who did what; access never depends on them.
 */
export const handler: PreTokenGenerationV2TriggerHandler = async (event) => {
  const values = [
    ...parseMultiValue(event.request.userAttributes["custom:app_roles"]),
    ...(event.request.groupConfiguration?.groupsToOverride ?? []),
  ];
  const { roles, sites } = mapAppRoles(values, allSites());
  const claims = { app_roles: roles.join(" "), app_sites: sites.join(" ") };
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
