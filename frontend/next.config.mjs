import { PHASE_PRODUCTION_BUILD } from "next/constants.js";

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => {
  const backendUrl = process.env.BACKEND_URL || "http://localhost:8080";

  const isNextBuild = process.argv.includes("build");

  if (phase === PHASE_PRODUCTION_BUILD && isNextBuild && !process.env.BACKEND_URL) {
    throw new Error("BACKEND_URL must be configured for production builds");
  }

  return {
    reactStrictMode: true,
    async rewrites() {
      const base = backendUrl.replace(/\/+$/, "");
      return [
        {
          source: '/auth/:path*',
          destination: `${base}/auth/:path*`,
        },
        {
          source: '/services/:path*',
          destination: `${base}/services/:path*`,
        },
        {
          source: '/api/:path*',
          destination: `${base}/api/:path*`,
        },
      ];
    },
  };
};

export default nextConfig;
