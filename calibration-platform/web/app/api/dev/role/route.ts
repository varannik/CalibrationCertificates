import { NextResponse, type NextRequest } from "next/server";

/** Development only: switch the sample-mode person's role, e.g. /api/dev/role?r=technician. Not found anywhere else. */
export function GET(req: NextRequest) {
  if (!(process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1")) return new Response("Not found", { status: 404 });
  const role = req.nextUrl.searchParams.get("r") ?? "quality";
  const res = NextResponse.redirect(new URL(req.nextUrl.searchParams.get("next") ?? "/dashboard", req.url));
  res.cookies.set("calib.devrole", ["viewer", "technician", "quality", "manager"].includes(role) ? role : "quality", { path: "/", httpOnly: true, sameSite: "lax" });
  return res;
}
