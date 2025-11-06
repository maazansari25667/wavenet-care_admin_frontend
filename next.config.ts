import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Removed static export config for proper SSR support
  trailingSlash: false,
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
