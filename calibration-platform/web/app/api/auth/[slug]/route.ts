import type { NextRequest } from "next/server";
import { amplify } from "@/lib/amplify";

// /api/auth/sign-in, /sign-in-callback, /sign-out, /sign-out-callback: Amplify's OAuth flow through the Cognito
// hosted pages. Kept for Entra ID federation; email and password sign-in uses /sign-in and /api/auth/flow.
export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const handlers = amplify().createAuthRouteHandlers({
    redirectOnSignInComplete: "/dashboard",
    redirectOnSignOutComplete: "/signed-out",
  });
  return handlers(request, context);
}
