import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://commerce-os-2027.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ArthaClass — CBSE Class XII Commerce, engineered for 95%+",
    template: "%s · ArthaClass",
  },
  description:
    "The institutional-grade CBSE Class XII Commerce workspace: NCERT-aligned lessons, board-pattern mock tests, spaced repetition, mastery analytics and an AI tutor trained on 2026–27 marking schemes.",
  manifest: "/manifest.json",
  applicationName: "ArthaClass",
  appleWebApp: { capable: true, title: "ArthaClass", statusBarStyle: "default" },
  keywords: ["CBSE", "Class 12", "Commerce", "Accountancy", "Business Studies", "Economics", "2026-27", "AI tutor"],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "ArthaClass",
    title: "ArthaClass — CBSE Class XII Commerce, engineered for 95%+",
    description:
      "NCERT-aligned lessons, board-pattern mock tests, spaced repetition, mastery analytics and an AI tutor trained on 2026–27 marking schemes.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "ArthaClass — CBSE Class XII Commerce",
    description: "Lessons, mocks, spaced repetition and an AI tutor for the 2026–27 board session.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b5d46",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
