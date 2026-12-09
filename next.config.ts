import type { NextConfig } from "next";

// Cache Components is off: every page here shows per-user data, so the
// classic fully dynamic rendering is simpler and has no downside.
const nextConfig: NextConfig = {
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
