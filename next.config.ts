import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Both galleries previously lived at /. Keep their bookmarks and shared styles.
  redirects: async () => ["icon", "q", "bloom", "style"].map(key => ({
    source: "/", has: [{ type: "query" as const, key }],
    destination: key === "icon" || key === "q" ? "/glass" : "/bloom",
    permanent: false,
  })),
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
