// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  images: {
    remotePatterns: [
      // Remove Clerk patterns - add any new patterns you need here
      // Example for other image sources:
      // {
      //   protocol: 'https',
      //   hostname: 'your-other-image-host.com',
      // },
    ],
  },
  
  
  /* config options here */
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
};

export default nextConfig;