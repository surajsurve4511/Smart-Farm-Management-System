import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  experimental: {
    serverActions: { bodySizeLimit: '12mb' },
  },
  // Browser regressions must not share the running developer server's cache/lock.
  distDir: process.env.FARM_E2E_DATABASE ? '.next-test' : '.next',
};

export default nextConfig;
