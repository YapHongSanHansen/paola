import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Builds a self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  // The local SQLite database (./data) is runtime data, never part of the build.
  outputFileTracingExcludes: { "/*": ["./data/**/*"] },
  cacheComponents: true,
  partialPrefetching: true,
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
