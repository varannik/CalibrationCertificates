/** Development only: stands in for the signed S3 download link in sample mode (make web-demo). Not found anywhere else. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1")) return new Response("Not found", { status: 404 });
  const { fixtureFile } = await import("@/lib/fixtures");
  const bytes = fixtureFile((await params).id);
  if (!bytes) return new Response("Not found", { status: 404 });
  const inline = new URL(req.url).searchParams.get("inline") === "1";
  return new Response(bytes as BodyInit, { headers: { "content-type": "application/pdf", "content-disposition": `${inline ? "inline" : "attachment"}; filename="certificate.pdf"` } });
}
