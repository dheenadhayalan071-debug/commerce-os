import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://commerce-os-2027.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/auth/callback"],
        // Signed-in surfaces and machine endpoints have nothing to index.
        disallow: ["/dashboard", "/learn", "/practice", "/tests", "/planner", "/roadmap", "/analytics", "/resources", "/settings", "/tutor", "/api/"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
