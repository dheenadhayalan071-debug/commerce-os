import { NextRequest, NextResponse } from "next/server";
import { chatLLM } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(req: NextRequest) {
  try {
    const { name = "Student", daysToExam = 75, readiness = 0, streak = 0, minutesToday = 0, dailyTarget = 180, dueCards = 0, weak = [], subjects = [] } = await req.json();

    const summary = `Student: ${name}
Days to CBSE board exam: ${daysToExam}
Overall readiness: ${readiness}/100
Study streak: ${streak} days
Minutes studied today: ${minutesToday} (daily target ${dailyTarget})
Flashcards due: ${dueCards}
Weakest chapters: ${weak.length ? weak.join("; ") : "no attempt data yet"}
Subject readiness: ${subjects.length ? subjects.join("; ") : "not started"}`;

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

    if (result?.text) return NextResponse.json({ briefing: result.text, provider: result.provider });

    const focus = weak[0] ? weak[0] : "your highest-weightage untouched chapter";
    return NextResponse.json({
      provider: "fallback",
      briefing: `- **Focus now** — ${minutesToday >= dailyTarget ? "Bank the momentum: revise" : "Start with"} ${focus} for 45 focused minutes.\n- **Watch out** — ${readiness < 50 ? "Coverage is thin; a mock now would mostly test gaps. Teach the concept first." : "Don't let practice accuracy hide weak retention — clear due flashcards."}\n- **Win condition** — ${dailyTarget} minutes logged${dueCards ? ` and ${dueCards} flashcards recalled` : ""} before you close the app.`,
    });
  } catch {
    return NextResponse.json({ error: "briefing failed" }, { status: 500 });
  }
}
