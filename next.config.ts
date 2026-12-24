import type { NextConfig } from "next";
import { AFFILIATES } from "./src/lib/affiliates-config";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The server-side Chrome used to make PDFs needs its files included in the deployment.
  outputFileTracingIncludes: { "/api/pdf": ["./node_modules/@sparticuz/chromium/bin/**"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Short partner links, e.g. /hamasika -> /r/hamasika
  async redirects() {
    return Object.keys(AFFILIATES).map((code) => ({ source: `/${code}`, destination: `/r/${code}`, permanent: false }));
  },
};

export default nextConfig;
