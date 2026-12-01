/** @type {import('next').NextConfig} */
const backendUrl = process.env.BACKEND_URL || "http://localhost:8080";

if (process.env.NODE_ENV === "production" && !process.env.BACKEND_URL) {
  throw new Error("BACKEND_URL must be configured for production builds");
}

const nextConfig = {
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

export default nextConfig;
