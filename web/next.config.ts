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
  // The microphone is allowed only on the two live routes, for this origin only. The camera stays
  // blocked everywhere. Next applies the last matching entry for a header key, so order matters.
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Permissions-Policy", value: "microphone=(), camera=()" }] },
      ...["/live", "/table-mode"].map((source) => ({
        source, headers: [{ key: "Permissions-Policy", value: "microphone=(self), camera=()" }],
      })),
    ];
  },
};

export default nextConfig;
