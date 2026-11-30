import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This checkout is shared; keep Next's tracing and bundler rooted in web/.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  // Public demo: the live, table-mode and operator views need Claude or local files,
  // so a hosted copy sends visitors to the stored sample instead.
  async redirects() {
    if (process.env.OUR_TABLE_PUBLIC_DEMO !== "1") return [];
    return ["/live", "/table-mode", "/operator"].map((source) => ({ source, destination: "/table", permanent: false }));
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [{ key: "Permissions-Policy", value: "microphone=(), camera=()" }],
    }];
  },
};

export default nextConfig;
