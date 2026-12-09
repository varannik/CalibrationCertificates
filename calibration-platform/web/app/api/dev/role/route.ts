import { NextResponse, type NextRequest } from "next/server";

/**
 * Development only: switch the sample-mode person's role, e.g. /api/dev/role?r=technician. Not found anywhere else.
 * r=admin is a super admin (every role at every site, and People); &stale=1 dates their log-in 20 minutes back, to try the
 * "log in again first" step that disable, delete and an authenticator reset ask for.
 */
export function GET(req: NextRequest) {
  if (!(process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1")) return new Response("Not found", { status: 404 });
  const q = req.nextUrl.searchParams;
  const role = q.get("r") ?? "quality";
  const res = NextResponse.redirect(new URL(q.get("next") ?? "/dashboard", req.url));
  const opts = { path: "/", httpOnly: true, sameSite: "lax" as const };
  res.cookies.set("calib.devrole", ["viewer", "technician", "quality", "manager", "admin"].includes(role) ? role : "quality", opts);
  res.cookies.set("calib.devauth", String(Math.floor(Date.now() / 1000) - (q.get("stale") === "1" ? 20 * 60 : 0)), opts);
  return res;
}
