# Someone cannot sign in or sees the wrong sites

1. "Your account has no calibration role or site yet": the token has no `app_roles` or `app_sites`. Check the person's
   Entra app roles (or Cognito groups in dev and test): one `calib.role.<role>` and at least one `calib.site.<site>`.
2. Changes apply at the next sign-in or token refresh (at most an hour).
3. Entra federation broken for everyone: check the SAML certificate in the Entra enterprise app has not expired and
   that `entraMetadataUrl` still resolves.
4. Break-glass: an administrator can create a Cognito user in the pool, add it to the needed groups and require MFA
   (the pool enforces TOTP for Cognito users). Remove it when Entra works again.
