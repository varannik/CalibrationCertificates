import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // a self-contained Node.js server for the container
  outputFileTracingRoot: path.join(process.cwd(), ".."), // trace dependencies from the npm workspace root
  cacheComponents: true, // Next.js 16 Cache Components; request-time data sits inside <Suspense>
  partialPrefetching: true, // links prefetch each route's static shell; the session-dependent parts stream in
  poweredByHeader: false, // security headers come from CloudFront
};

export default nextConfig;
