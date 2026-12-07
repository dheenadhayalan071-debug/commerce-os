import { NextRequest, NextResponse } from "next/server";
import { chatLLM } from "@/lib/llm";
import { badRequest, methodNotAllowed, num, rateLimit, readJson, str, tooMany } from "@/lib/http";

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
  if (req.method !== "POST") return methodNotAllowed();

  const limit = await rateLimit(req, "evaluate", 30, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const parsed = await readJson(req, 32_000);
  if (!parsed.ok) return badRequest(parsed.message);

  const body = (parsed.value ?? {}) as Record<string, unknown>;
  const question = str(body.question, 1_500).trim();
  const modelAnswer = str(body.modelAnswer, 3_000).trim();
  const studentAnswer = str(body.studentAnswer, 4_000).trim();
  const marks = Math.round(num(body.marks, 1, 10, 4) * 2) / 2;
  const subject = str(body.subject, 60).trim() || "Commerce";
  const chapter = str(body.chapter, 120).trim();

  if (studentAnswer.length < 5) {
    return NextResponse.json(
      { score: 0, max: marks, feedback: ["Write at least a couple of sentences so the evaluator has something to mark."], missing: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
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
          content: `QUESTION: ${question}\n\nMODEL ANSWER / MARKING SCHEME: ${modelAnswer || "Not provided"}\n\nSTUDENT ANSWER: ${studentAnswer}`,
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
        const parsedJson = JSON.parse(cleaned.slice(start, end + 1));
        if (typeof parsedJson.score === "number" && Number.isFinite(parsedJson.score)) {
          return NextResponse.json(
            {
              score: Math.max(0, Math.min(marks, parsedJson.score)),
              max: marks,
              band: parsedJson.band ?? "partial",
              feedback: Array.isArray(parsedJson.feedback) ? parsedJson.feedback.slice(0, 3) : [],
              missing: Array.isArray(parsedJson.missing) ? parsedJson.missing.slice(0, 3) : [],
              ideal: parsedJson.ideal ?? null,
              provider: result.provider,
            },
            { headers: { "Cache-Control": "no-store" } }
          );
        }
      } catch {
        /* fall through to heuristic */
      }
    }

    const score = heuristic(studentAnswer, modelAnswer || question, marks);
    return NextResponse.json(
      {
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
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "evaluation failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
