import path from "node:path";
import type { NextConfig } from "next";

const repo = path.join(__dirname, "..");

/** Sitio estático de las demos publicadas (Cloudflare Pages). Los componentes salen de ../src. */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    root: repo,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
