import { NextRequest, NextResponse } from "next/server";
import { chatLLM, type ChatMessage } from "@/lib/llm";
import { badRequest, chatHistory, methodNotAllowed, rateLimit, readJson, str, tooMany } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODES: Record<string, string> = {
  explain:
    "Explain the concept from first principles, then show the exam-ready structure. Use short paragraphs, bold key terms, and a worked example where it helps.",
  hint:
    "Do NOT give the final answer. Give a progressive 3-step hint that nudges the student to the solution, ending with one guiding question.",
  check:
    "The student has attempted an answer. Evaluate it against CBSE marking practice: state what earns marks, what is missing, and show the ideal answer skeleton. Be precise and kind.",
  predict:
    "Act as a CBSE paper setter. Predict the most probable questions for this chapter for the 2026-27 board exam, with marks, and a one-line hint for each.",
  plan:
    "Create a realistic, time-boxed study plan that fits the student's stated hours. Prioritise by mark weightage and their weak areas.",
};

const LANGS: Record<string, string> = {
  en: "English",
  hi: "Hindi (use standard CBSE English terms for technical vocabulary)",
  ta: "Tamil (use standard CBSE English terms for technical vocabulary)",
};

function fallbackAnswer(mode: string, context?: string) {
  const heading = mode === "predict" ? "Predicted question pattern" : mode === "check" ? "Answer check (offline mode)" : "Guided answer";
  return `### ${heading}

The AI provider is not configured on this deployment yet, so here is the exam-first scaffold you can use:

1. **Identify the ask** — command word (explain / distinguish / compute / evaluate) decides your structure.
2. **Anchor to the syllabus** — ${context ? context.slice(0, 220) : "map the question to the chapter's value points"}.
3. **Write in CBSE format** — definition → 2 explain points → application/example → conclusion.

> Add \`GROQ_API_KEY\` in Vercel → Settings → Environment Variables to turn on live Llama 3.3 70B answers.`;
}

export async function POST(req: NextRequest) {
  if (req.method !== "POST") return methodNotAllowed();

  const limit = await rateLimit(req, "tutor", 30, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const parsed = await readJson(req, 24_000);
  if (!parsed.ok) return badRequest(parsed.message);

  const body = (parsed.value ?? {}) as Record<string, unknown>;
  const message = str(body.message, 2_000).trim();
  const context = str(body.context, 6_000);
  const mode = typeof body.mode === "string" && body.mode in MODES ? body.mode : "explain";
  const language = typeof body.language === "string" && body.language in LANGS ? body.language : "en";
  const history = chatHistory(body.history, 8, 2_000);

  if (!message) return badRequest("message is required");

  try {
    const systemPrompt = `You are ArthaClass AI — a senior CBSE Class XII Commerce teacher with 20 years of board-exam evaluation experience (session 2026-27).
Subject coverage: Accountancy (055), Business Studies (054), Economics (030), English Core (301), Applied Mathematics (241), Mathematics (041), Physical Education (048), Political Science (028), Informatics Practices (065).

Rules:
- ${MODES[mode]}
- Respond in ${LANGS[language]}.
- Use clean Markdown: bold key terms, numbered working notes, and tables for comparisons. Never output raw LaTeX; write formulas plainly.
- Be concrete: quote formats, formulas, marking-scheme language and common examiner traps.
- Keep answers under 320 words unless the student asks for a full model answer.
- If the student asks something outside CBSE Class XII Commerce, say so briefly and redirect.

Grounded curriculum context:
${context || "Use the official CBSE 2026-27 syllabus and NCERT textbooks."}`;

    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content }) as ChatMessage),
      { role: "user", content: message },
    ];

    const result = await chatLLM({ messages, temperature: mode === "predict" ? 0.45 : 0.25, maxTokens: 1000, stream: true });

    if (!result) {
      return NextResponse.json(
        { answer: fallbackAnswer(mode, context), provider: "fallback" },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (result.stream) {
      return new Response(result.stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-LLM-Provider": result.provider,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    return NextResponse.json(
      { answer: result.text, provider: result.provider },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    // Never surface provider errors to the student; degrade to the exam scaffold.
    return NextResponse.json(
      { answer: fallbackAnswer(mode, context), provider: "fallback" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
