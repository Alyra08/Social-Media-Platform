import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dashboard data is per-request and approval-sensitive, so pages render dynamically.
  cacheComponents: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "node-cron", "@resvg/resvg-js"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "25mb" },
    // proxy.ts buffers request bodies and cuts them off at 10 MB by default, which breaks larger uploads.
    proxyClientMaxBodySize: "25mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
