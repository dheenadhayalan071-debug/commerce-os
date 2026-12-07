/**
 * Provider-agnostic LLM helper for the ArthaClass server routes.
 * Priority: Groq (Llama 3.3 70B) → Gemini 2.5 Flash → OpenRouter free models.
 * Every provider is optional; the UI degrades to a deterministic fallback.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export interface LLMResult {
  text: string;
  provider: string;
  stream?: ReadableStream<Uint8Array> | null;
}

/**
 * Every outbound provider call is time-boxed so a hung upstream can never pin a
 * serverless invocation until the platform kills it.
 */
const LLM_TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 20_000);
const timeoutSignal = () => AbortSignal.timeout(LLM_TIMEOUT_MS);

/** Logs the failure mode only — never the key, the prompt or the provider body. */
function noteProviderFailure(provider: string, res?: Response) {
  console.warn(`[llm] ${provider} unavailable${res ? ` (${res.status})` : ""}`);
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function hasAnyLLM() {
  return Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY);
}

async function tryGroq(messages: ChatMessage[], temperature: number, maxTokens: number, stream: boolean): Promise<LLMResult | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: timeoutSignal(),
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages,
        temperature,
        max_tokens: maxTokens,
        stream,
      }),
    });
    if (!res.ok) {
      noteProviderFailure("groq", res);
      return null;
    }
    if (stream) return { text: "", provider: "groq/llama-3.3-70b", stream: res.body };
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return text ? { text, provider: "groq/llama-3.3-70b" } : null;
  } catch {
    noteProviderFailure("groq");
    return null;
  }
}

async function tryGemini(messages: ChatMessage[], temperature: number, maxTokens: number): Promise<LLMResult | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const res = await fetch(`${GEMINI_BASE}/${process.env.GEMINI_MODEL || "gemini-2.5-flash"}:generateContent?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: timeoutSignal(),
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents,
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });
    if (!res.ok) {
      noteProviderFailure("gemini", res);
      return null;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text).join("");
    return text ? { text, provider: "google/gemini-2.5-flash" } : null;
  } catch {
    noteProviderFailure("gemini");
    return null;
  }
}

async function tryOpenRouter(messages: ChatMessage[], temperature: number, maxTokens: number): Promise<LLMResult | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://commerce-os-2027.vercel.app",
        "X-Title": "ArthaClass",
      },
      signal: timeoutSignal(),
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    });
    if (!res.ok) {
      noteProviderFailure("openrouter", res);
      return null;
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    return text ? { text, provider: "openrouter/free" } : null;
  } catch {
    noteProviderFailure("openrouter");
    return null;
  }
}

export async function chatLLM(opts: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}): Promise<LLMResult | null> {
  const { messages, temperature = 0.25, maxTokens = 1000, stream = false } = opts;
  if (stream) {
    const groq = await tryGroq(messages, temperature, maxTokens, true);
    if (groq) return groq;
  }
  const groq = await tryGroq(messages, temperature, maxTokens, false);
  if (groq) return groq;
  const gemini = await tryGemini(messages, temperature, maxTokens);
  if (gemini) return gemini;
  const openrouter = await tryOpenRouter(messages, temperature, maxTokens);
  if (openrouter) return openrouter;
  return null;
}
