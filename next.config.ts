import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep Prisma out of the bundle; it's resolved at runtime from node_modules.
  // Required for Prisma to work correctly on serverless (Netlify) functions.
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
