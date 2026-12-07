/**
 * Small, dependency-free helpers for API routes:
 * request validation, bounded input, and per-instance rate limiting.
 *
 * Rate limiting is in-memory, so it is per serverless instance. It stops a single
 * client from hammering one warm function; it is not a global quota. For a global
 * quota, put Vercel WAF / Upstash in front of these routes.
 */

const BUCKETS = new Map<string, { count: number; resetAt: number }>();
const MAX_BUCKETS = 5000;

export interface RateLimitResult {
  ok: boolean;
  retryAfter: number;
  remaining: number;
}

export function rateLimit(req: Request, bucket: string, limit: number, windowMs: number): RateLimitResult {
  const key = `${bucket}:${clientKey(req)}`;
  const now = Date.now();
  const entry = BUCKETS.get(key);

  if (!entry || entry.resetAt <= now) {
    if (BUCKETS.size > MAX_BUCKETS) {
      // Cheap eviction: drop everything already expired.
      for (const [k, v] of BUCKETS) if (v.resetAt <= now) BUCKETS.delete(k);
    }
    BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0, remaining: limit - 1 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)), remaining: 0 };
  }
  return { ok: true, retryAfter: 0, remaining: limit - entry.count };
}

/** Best-effort client identity. Vercel sets x-forwarded-for; proxy headers are trimmed. */
export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const first = fwd.split(",")[0]?.trim();
  if (first) return first;
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function tooMany(retryAfter: number) {
  return Response.json(
    { error: "Too many requests. Take a breath and try again in a moment." },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
  );
}

export function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400, headers: { "Cache-Control": "no-store" } });
}

export function methodNotAllowed(allow = "POST") {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { Allow: allow } });
}

/** Reads JSON with a hard byte cap so a huge body cannot exhaust memory. */
export async function readJson(req: Request, maxBytes = 24_000): Promise<{ ok: true; value: unknown } | { ok: false; message: string }> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared && declared > maxBytes) return { ok: false, message: "Request body too large." };
  try {
    const raw = await req.text();
    if (raw.length > maxBytes) return { ok: false, message: "Request body too large." };
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, message: "Body must be valid JSON." };
  }
}

export function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function num(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function strArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((v) => str(v, maxLen).trim())
    .filter(Boolean);
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

/** Normalises model history: bounded length, only user/assistant roles. */
export function chatHistory(value: unknown, maxTurns: number, maxChars: number): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-maxTurns)
    .filter((v): v is { role: string; content: string } => !!v && typeof v === "object")
    // Drop anything that is not a real conversation turn — never coerce a
    // "system" role into an assistant message (prompt-injection vector).
    .filter((v) => v.role === "user" || v.role === "assistant")
    .map((v) => ({
      role: v.role === "user" ? ("user" as const) : ("assistant" as const),
      content: str(v.content, maxChars),
    }))
    .filter((v) => v.content.trim().length > 0);
}
