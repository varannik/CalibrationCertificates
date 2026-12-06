import type { PreTokenGenerationV2TriggerHandler } from "aws-lambda";
import { mapAppRoles, parseMultiValue } from "../shared/principal";
import { allSites } from "../shared/sites";

/**
 * Cognito pre-token generation (V2): turns Entra app roles (custom:app_roles) and Cognito groups into two claims,
 * app_roles and app_sites, in both the ID and the access token. The API and Verified Permissions read only these.
 */
export const handler: PreTokenGenerationV2TriggerHandler = async (event) => {
  const values = [
    ...parseMultiValue(event.request.userAttributes["custom:app_roles"]),
    ...(event.request.groupConfiguration?.groupsToOverride ?? []),
  ];
  const { roles, sites } = mapAppRoles(values, allSites());
  const claims = { app_roles: roles.join(" "), app_sites: sites.join(" ") };

  event.response = {
    claimsAndScopeOverrideDetails: {
      idTokenGeneration: { claimsToAddOrOverride: claims },
      accessTokenGeneration: { claimsToAddOrOverride: claims },
    },
  };
  return event;
};
