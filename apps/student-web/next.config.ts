import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // On Vercel Services, top-level vercel.json rewrites route /api/v1/(.*) and /health to `backend`.
    if (process.env.VERCEL) {
      return [];
    }
    const localBackend = process.env.BACKEND_URL || "http://127.0.0.1:8000";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${localBackend}/api/v1/:path*`,
      },
      {
        source: "/health",
        destination: `${localBackend}/health`,
      },
    ];
  },
};

export default nextConfig;
