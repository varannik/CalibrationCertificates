import { RevokeTokenCommand } from "@aws-sdk/client-cognito-identity-provider";
import { AUTH_KEY_PREFIX } from "aws-amplify/adapter-core";
import { NextResponse, type NextRequest } from "next/server";
import { appUrl, clientId, idp, sameOrigin, sessionCookieKeys } from "@/lib/session";

/** Sign out: revoke the refresh token at Cognito, clear every session cookie, go back to the front page. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Requests must come from this app." }, { status: 403 });
  const prefix = `${AUTH_KEY_PREFIX}.${clientId()}.`;
  const user = req.cookies.get(`${prefix}LastAuthUser`)?.value;
  const refresh = user ? req.cookies.get(sessionCookieKeys(user).refreshToken)?.value : undefined;
  if (refresh) {
    try { await idp().send(new RevokeTokenCommand({ ClientId: clientId(), Token: refresh })); }
    catch (e) { console.warn(`sign-out: revoke failed: ${(e as { name?: string })?.name ?? "error"}`); }
  }
  const res = NextResponse.redirect(appUrl("/"), 303);
  for (const c of req.cookies.getAll()) if (c.name.startsWith(prefix)) res.cookies.set(c.name, "", { path: "/", maxAge: 0 });
  return res;
}
