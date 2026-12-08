import { NextRequest, NextResponse } from "next/server";
import { chatLLM } from "@/lib/llm";
import { badRequest, methodNotAllowed, num, rateLimit, readJson, str, strArray, tooMany } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(req: NextRequest) {
  if (req.method !== "POST") return methodNotAllowed();

  const limit = await rateLimit(req, "briefing", 20, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const parsed = await readJson(req, 12_000);
  if (!parsed.ok) return badRequest(parsed.message);

  const body = (parsed.value ?? {}) as Record<string, unknown>;
  const name = str(body.name, 60).trim() || "Student";
  const daysToExam = Math.round(num(body.daysToExam, 0, 900, 75));
  const readiness = Math.round(num(body.readiness, 0, 100, 0));
  const streak = Math.round(num(body.streak, 0, 3650, 0));
  const minutesToday = Math.round(num(body.minutesToday, 0, 1440, 0));
  const dailyTarget = Math.round(num(body.dailyTarget, 15, 720, 180));
  const dueCards = Math.round(num(body.dueCards, 0, 5000, 0));
  const weak = strArray(body.weak, 6, 120);
  const subjects = strArray(body.subjects, 12, 120);

  const summary = `Student: ${name}
Days to CBSE board exam: ${daysToExam}
Overall readiness: ${readiness}/100
Study streak: ${streak} days
Minutes studied today: ${minutesToday} (daily target ${dailyTarget})
Flashcards due: ${dueCards}
Weakest chapters: ${weak.length ? weak.join("; ") : "no attempt data yet"}
Subject readiness: ${subjects.length ? subjects.join("; ") : "not started"}`;

  try {
    const result = await chatLLM({
      messages: [
        {
          role: "system",
          content: `You are the academic director of a premium CBSE coaching institute. Write a short daily briefing for one Class XII Commerce student.
Output exactly three Markdown bullets, each under 26 words, in this order:
1. **Focus now** — the single highest-leverage action for today, naming a chapter.
2. **Watch out** — a specific risk visible in the data (or an exam trap if no data).
3. **Win condition** — a measurable target for today.
No preamble, no headings, no closing line. Be direct and specific.`,
        },
        { role: "user", content: summary },
      ],
      temperature: 0.3,
      maxTokens: 260,
    });

    if (result?.text) {
      return NextResponse.json({ briefing: result.text, provider: result.provider }, { headers: { "Cache-Control": "no-store" } });
    }

    const focus = weak[0] ? weak[0] : "your highest-weightage untouched chapter";
    return NextResponse.json(
      {
        provider: "fallback",
        briefing: `- **Focus now** — ${minutesToday >= dailyTarget ? "Bank the momentum: revise" : "Start with"} ${focus} for 45 focused minutes.\n- **Watch out** — ${
          readiness < 50 ? "Coverage is thin; a mock now would mostly test gaps. Teach the concept first." : "Don't let practice accuracy hide weak retention — clear due flashcards."
        }\n- **Win condition** — ${dailyTarget} minutes logged${dueCards ? ` and ${dueCards} flashcards recalled` : ""} before you close the app.`,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "briefing failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
