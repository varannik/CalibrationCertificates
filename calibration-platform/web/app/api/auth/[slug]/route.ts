import type { NextRequest } from "next/server";
import { amplify } from "@/lib/amplify";

// /api/auth/sign-in, /sign-in-callback, /sign-out, /sign-out-callback: the Amplify server-side auth flow
export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const handlers = amplify().createAuthRouteHandlers({
    redirectOnSignInComplete: "/",
    redirectOnSignOutComplete: "/signed-out",
  });
  return handlers(request, context);
}
