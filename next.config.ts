import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Older Glass bookmarks used the homepage before Bloom moved there.
  redirects: async () => ["icon", "q"].map(key => ({
    source: "/", has: [{ type: "query" as const, key }], destination: "/glass", permanent: false,
  })),
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
