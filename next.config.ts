import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The crew view moved to /redat. Keep old bookmarks working without a 404;
  // the old path is never rendered in the UI.
  async redirects() {
    return [{ source: "/weyala", destination: "/redat", permanent: true }];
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
