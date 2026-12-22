import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tabs already opened or preloaded show instantly for a minute. Any save (server action) clears this cache.
  experimental: { staleTimes: { dynamic: 60, static: 60 } },
};

export default nextConfig;
