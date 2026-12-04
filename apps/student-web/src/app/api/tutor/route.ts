import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { message, context, language = "en", mode = "explain" } = await req.json();
    const groqKey = process.env.GROQ_API_KEY;

    const langLabel =
      language === "hi"
        ? "Hindi (preserving standard CBSE English accounting/commerce terms)"
        : language === "ta"
        ? "Tamil (preserving standard CBSE English accounting/commerce terms)"
        : "English";

    if (groqKey) {
      const systemPrompt = `You are ArthaClass AI, an expert, patient CBSE Class XII Commerce teacher (Session 2026-27).
Mode: ${mode === "hint" ? "Give a progressive step-by-step hint without immediately revealing the final answer." : "Give a clear, structured CBSE Board-exam-ready explanation with Working Notes / Value Points."}
Respond in ${langLabel}. Use clean Markdown formatting (bold key terms, bullet points, and tables where helpful).
Grounded CBSE/NCERT Context:
${context || "Use official CBSE Class XII Commerce 2026-27 syllabus and NCERT marking schemes."}`;

      const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message },
          ],
          temperature: 0.25,
          max_tokens: 900,
        }),
      });

      if (groqRes.ok) {
        const data = await groqRes.json();
        const answer = data.choices?.[0]?.message?.content;
        if (answer) {
          return NextResponse.json({ answer, provider: "groq-llama-3.3-70b" });
        }
      }
    }

    return NextResponse.json({ answer: null, provider: "fallback" });
  } catch {
    return NextResponse.json({ answer: null, provider: "fallback" });
  }
}
