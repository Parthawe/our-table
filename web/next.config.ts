import type { NextConfig } from "next";

// GitHub Pages build (npm run build:static). It exports the stored sample as plain files
// under /our-table. scripts/static-build.sh moves the server-only routes aside first.
const staticExport = process.env.OUR_TABLE_STATIC === "1";
const basePath = "/our-table";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This checkout is shared; keep Next's tracing and bundler rooted in web/.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  ...(staticExport ? {
    output: "export",
    basePath,
    assetPrefix: basePath,
    // table/index.html rather than table.html, so any static host serves /table/.
    trailingSlash: true,
    images: { unoptimized: true },
    // Tests import the route handlers that static-build.sh moves aside; npm run check still types them.
    typescript: { tsconfigPath: "tsconfig.static.json" },
    // Not secrets: the client reads these to use the sample snapshot and prefix image paths.
    // OUR_TABLE_LIVE_URL is the hosted live table's public address (saidoverdinner.com), if there is one.
    env: { NEXT_PUBLIC_STATIC_DEMO: "1", NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_LIVE_TABLE_URL: process.env.OUR_TABLE_LIVE_URL ?? "" },
  } satisfies NextConfig : {
    // Public demo: the live, table-mode and operator views need Claude or local files,
    // so a hosted copy sends visitors to the stored sample instead.
    async redirects() {
      if (process.env.OUR_TABLE_PUBLIC_DEMO !== "1") return [];
      return ["/table-mode", "/operator"].map((source) => ({ source, destination: "/", permanent: false }));
    },
    // The microphone is allowed only on the two live routes, for this origin only. The camera stays
    // blocked everywhere. Next applies the last matching entry for a header key, so order matters.
    async headers() {
      return [
        // nosniff: a kept dish's PNG and the API's JSON are only ever read as what they say they are.
        { source: "/:path*", headers: [{ key: "Permissions-Policy", value: "microphone=(), camera=()" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
        ...["/table-mode"].map((source) => ({
          source, headers: [{ key: "Permissions-Policy", value: "microphone=(self), camera=()" }, { key: "X-Content-Type-Options", value: "nosniff" }],
        })),
      ];
    },
  } satisfies NextConfig),
};

export default nextConfig;
