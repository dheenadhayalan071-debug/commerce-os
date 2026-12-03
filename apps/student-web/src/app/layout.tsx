import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CBSE Commerce OS — Class XII (2026–27)",
  description: "Multilingual, AI-powered academic preparation platform for CBSE Class XII Commerce students.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
