# 0007 The app's own sign-in screens, run on its server

**Status:** accepted, 2026-12-07

**Decision.** People sign in on the app's own pages (`/sign-in`), not Cognito's hosted pages. Each step posts to
`/api/auth/flow`, which calls Cognito from the server: `USER_PASSWORD_AUTH`, then the challenges Cognito returns
(a new password on first sign-in, authenticator setup with a QR code, then a 6-digit TOTP code on every sign-in, since
MFA is required on the pool), and forgotten-password reset. On success the server writes the same HttpOnly cookies
the Amplify adapter writes after its OAuth flow, so `fetchAuthSession`, the proxy check and the API calls are
unchanged. `/api/auth/logout` revokes the refresh token and clears them. Cognito's session string travels between
steps in an HttpOnly, SameSite=Strict cookie scoped to `/api/auth`; each step has 15 minutes, enough to install an
authenticator app. The hosted-page OAuth routes stay for Entra ID federation.

**Why.** The hosted pages can't carry the product's design, and a browser-side sign-in (Amplify `signIn`) would keep
tokens in cookies that page scripts can read. Running the flow on the server keeps ADR 0004's rule: tokens never reach
the browser's scripts. POSTs are refused unless their Origin is the app's own.

**Consequences.**
- The password passes through the app's server: TLS from the browser to CloudFront and from the server to Cognito,
  but plain HTTP on the private hop from CloudFront to the internal load balancer. Moving that hop to HTTPS needs a
  certificate on the load balancer (a custom domain).
- Cognito's threat protection sees the server's NAT address for every sign-in, not the person's. Passing the real
  address (`UserContextData`) needs a confidential app client with a secret; revisit when adaptive authentication
  matters.
- Errors are worded so they never confirm whether an account exists (the client also prevents user-existence errors).
