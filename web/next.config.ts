import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This checkout is shared; keep Next's tracing and bundler rooted in web/.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  async headers() {
    return [{
      source: "/:path*",
      headers: [{ key: "Permissions-Policy", value: "microphone=(), camera=()" }],
    }];
  },
};

export default nextConfig;
