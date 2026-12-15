import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The app is built to static files in `out/`, which the backend serves.
  output: "export",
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
