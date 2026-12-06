import { createServerRunner } from "@aws-amplify/adapter-nextjs";

/**
 * Server-side sign-in with Cognito (authorisation code + PKCE). Tokens live in HTTP-only cookies set by the
 * /api/auth/* route handlers; the browser never handles them. Built lazily so `next build` needs no environment.
 */
let runner: ReturnType<typeof createServerRunner> | undefined;

export function amplify() {
  if (runner) return runner;
  const origin = process.env.AMPLIFY_APP_ORIGIN;
  const need = ["USER_POOL_ID", "USER_POOL_CLIENT_ID", "AUTH_DOMAIN", "AMPLIFY_APP_ORIGIN"].filter((k) => !process.env[k]);
  if (need.length) throw new Error(`Missing environment: ${need.join(", ")}`);
  runner = createServerRunner({
    config: {
      Auth: {
        Cognito: {
          userPoolId: process.env.USER_POOL_ID!,
          userPoolClientId: process.env.USER_POOL_CLIENT_ID!,
          loginWith: {
            oauth: {
              domain: process.env.AUTH_DOMAIN!,
              scopes: ["openid", "email", "profile"],
              redirectSignIn: [`${origin}/api/auth/sign-in-callback`],
              redirectSignOut: [`${origin}/api/auth/sign-out-callback`],
              responseType: "code",
            },
          },
        },
      },
    },
    runtimeOptions: { cookies: { sameSite: "lax", maxAge: 60 * 60 * 12 } },
  });
  return runner;
}
