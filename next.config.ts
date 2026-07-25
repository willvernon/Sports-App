import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // ESPN serves all team logos / player headshots from these CDNs.
    remotePatterns: [
      { protocol: "https", hostname: "a.espncdn.com" },
      { protocol: "https", hostname: "secure.espncdn.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },
};

export default nextConfig;
