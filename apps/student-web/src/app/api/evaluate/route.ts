import { NextRequest, NextResponse } from "next/server";
import { chatLLM } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 45;

function heuristic(student: string, model: string, marks: number) {
  const stop = new Set(["the", "and", "of", "is", "to", "in", "a", "an", "for", "on", "with", "that", "this", "are", "be", "as", "by", "it"]);
  const words = (t: string) =>
    new Set(
      t
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 3 && !stop.has(w))
    );
  const s = words(student);
  const m = words(model);
  const hits = [...m].filter((w) => s.has(w)).length;
  const coverage = m.size ? hits / m.size : 0;
  const lengthFactor = Math.min(1, student.trim().split(/\s+/).length / 45);
  const ratio = Math.max(0, Math.min(1, coverage * 0.7 + lengthFactor * 0.3));
  const raw = ratio * marks;
  return Math.min(marks, Math.max(0.5, Math.round(raw * 2) / 2));
}

export async function POST(req: NextRequest) {
  try {
    const { question, modelAnswer, studentAnswer, marks = 4, subject = "Commerce", chapter = "" } = await req.json();
    if (!studentAnswer || studentAnswer.trim().length < 5) {
      return NextResponse.json({ score: 0, max: marks, feedback: ["Write at least a couple of sentences so the evaluator has something to mark."], missing: [] });
    }

    const result = await chatLLM({
      messages: [
        {
          role: "system",
          content: `You are a strict but fair CBSE Class XII ${subject} examiner marking a ${marks}-mark answer${chapter ? ` from "${chapter}"` : ""}.
Return ONLY valid JSON, no markdown fences, with this shape:
{"score": number (0 to ${marks}, .5 increments), "band": "full|most|partial|poor", "feedback": [2-3 short strings], "missing": [1-3 short strings of value points missed], "ideal": "one-sentence model answer skeleton"}
Judge on: correct concept, CBSE value points, working note/structure, and whether the command word was answered. Do not reward padding.`,
        },
        {
          role: "user",
          content: `QUESTION: ${question}\n\nMODEL ANSWER / MARKING SCHEME: ${modelAnswer}\n\nSTUDENT ANSWER: ${studentAnswer}`,
        },
      ],
      temperature: 0.1,
      maxTokens: 600,
    });

    if (result?.text) {
      try {
        const cleaned = result.text.replace(/```json|```/g, "").trim();
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        if (typeof parsed.score === "number") {
          return NextResponse.json({
            score: Math.max(0, Math.min(marks, parsed.score)),
            max: marks,
            band: parsed.band ?? "partial",
            feedback: Array.isArray(parsed.feedback) ? parsed.feedback.slice(0, 3) : [],
            missing: Array.isArray(parsed.missing) ? parsed.missing.slice(0, 3) : [],
            ideal: parsed.ideal ?? null,
            provider: result.provider,
          });
        }
      } catch {
        /* fall through to heuristic */
      }
    }

    const score = heuristic(studentAnswer, modelAnswer, marks);
    return NextResponse.json({
      score,
      max: marks,
      band: score >= marks * 0.85 ? "full" : score >= marks * 0.6 ? "most" : score >= marks * 0.3 ? "partial" : "poor",
      feedback: [
        `Keyword coverage suggests ${score}/${marks}. Compare with the model answer below.`,
        "Add CBSE value points and a closing line to secure application marks.",
      ],
      missing: [],
      ideal: null,
      provider: "heuristic",
    });
  } catch {
    return NextResponse.json({ error: "evaluation failed" }, { status: 500 });
  }
}
