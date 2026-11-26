import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // El resumen de diseño lee las notas de rubro en tiempo de ejecución (src/lib/demos/rubro-notes-file.ts).
  outputFileTracingIncludes: {
    "/": ["./docs/taste/rubro-*.md"],
    "/demos/*": ["./docs/taste/rubro-*.md"],
  },
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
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
