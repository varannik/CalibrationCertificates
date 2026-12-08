import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every page. The front page, sign-in and signed-out pages are public; anything else needs the Cognito
 * session cookies, or the visitor goes to /sign-in and comes back afterwards. Signed-in people skip the sign-in page.
 * Token validity is checked again on the server for each request (fetchAuthSession) and by the API's JWT authorizer.
 */
const PUBLIC = new Set(["/", "/sign-in", "/signed-out"]);

// Local sample mode (make web-demo): no AWS sign-in. Never true in a production build.
const FIXTURES = process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (FIXTURES) return NextResponse.next();
  const signedIn = request.cookies.getAll().some((c) => c.name.startsWith("CognitoIdentityServiceProvider.") && c.name.endsWith(".accessToken"));
  if (pathname === "/sign-in" && signedIn) return NextResponse.redirect(new URL("/dashboard", request.url));
  if (signedIn || PUBLIC.has(pathname)) return NextResponse.next();
  const to = new URL("/sign-in", request.url);
  to.searchParams.set("next", pathname + search);
  return NextResponse.redirect(to);
}

export const config = {
  // everything except the auth API, health, and static files
  matcher: ["/((?!api/auth|api/health|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)"],
};
