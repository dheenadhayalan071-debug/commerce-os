import type { NextConfig } from "next";

/**
 * Content-Security-Policy notes:
 * - `unsafe-inline` for scripts and styles is required by the Next.js app router
 *   bootstrap and Tailwind's inline style attributes. Everything else is locked
 *   to self; third-party origins are allow-listed explicitly.
 * - Supabase (REST + realtime websocket) is the only data origin the browser talks to.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'self' https://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  experimental: {
    // Smaller client bundles: only the icons that are imported get pulled in.
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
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
