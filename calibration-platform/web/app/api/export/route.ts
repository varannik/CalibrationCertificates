import type { NextRequest } from "next/server";
import { apiText, ApiError } from "@/lib/api";

/** The register as CSV, passed through from the API with the person's token (every role may export its own sites). */
export async function GET(req: NextRequest) {
  const site = req.nextUrl.searchParams.get("site") ?? "";
  if (!/^[a-z0-9-]{1,40}$/.test(site)) return new Response("Unknown site", { status: 400 });
  try {
    const { body, type, disposition } = await apiText(`/v1/export?site=${site}`);
    return new Response(body, {
      headers: {
        "content-type": type,
        "content-disposition": disposition ?? `attachment; filename="calibration-register-${site}.csv"`,
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    return new Response(err instanceof ApiError ? err.message : "The export failed", { status });
  }
}
