/** Development only: stands in for the S3 upload link in sample mode (make web-demo). Not found anywhere else. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(process.env.NODE_ENV === "development" && process.env.CALIB_FIXTURES === "1")) return new Response("Not found", { status: 404 });
  const { fixtureUpload } = await import("@/lib/fixtures");
  const ok = fixtureUpload((await params).id, new Uint8Array(await req.arrayBuffer()));
  return new Response(null, { status: ok ? 200 : 409 });
}
