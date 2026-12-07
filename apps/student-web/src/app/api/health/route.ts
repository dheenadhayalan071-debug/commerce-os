import { NextResponse } from "next/server";
import { sharedRateLimitConfigured } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness/readiness probe. Reports configuration presence only — never values.
 */
export function GET() {
  const providers = {
    groq: Boolean(process.env.GROQ_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
  };
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  return NextResponse.json(
    {
      ok: true,
      service: "artha-web",
      time: new Date().toISOString(),
      ai: { ...providers, anyConfigured: providers.groq || providers.gemini || providers.openrouter },
      supabase: { urlFromEnv: hasUrl, keyFromEnv: hasKey, mode: hasUrl && hasKey ? "env" : "builtin-public-fallback" },
      rateLimit: { store: sharedRateLimitConfigured() ? "redis" : "memory" },
      auth: { middleware: true, session: "cookies" },
      runtime: process.env.VERCEL ? "vercel" : "local",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
