import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every page: without Cognito session cookies, send the person to sign in. Token validity is checked
 * again on the server for each request (fetchAuthSession) and by the API's JWT authorizer.
 */
export function proxy(request: NextRequest) {
  const signedIn = request.cookies.getAll().some((c) => c.name.startsWith("CognitoIdentityServiceProvider.") && c.name.endsWith(".accessToken"));
  if (signedIn) return NextResponse.next();
  return NextResponse.redirect(new URL("/api/auth/sign-in", request.url));
}

export const config = {
  // everything except auth routes, health, the signed-out page and static files
  matcher: ["/((?!api/auth|api/health|signed-out|_next/static|_next/image|favicon.ico).*)"],
};
