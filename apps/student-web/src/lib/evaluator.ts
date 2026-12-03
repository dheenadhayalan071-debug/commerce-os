export function computeMastery(a: number, r: number, c: number, t: number): number {
  const m = 0.4 * a + 0.25 * r + 0.2 * c + 0.15 * t;
  return Math.round(Math.max(0, Math.min(100, m)) * 10) / 10;
}

function extractNumbers(text: string): number[] {
  const cleaned = text.replace(/,/g, "").replace(/₹/g, " ").replace(/Rs\.?/gi, " ");
  const matches = cleaned.match(/-?\d+(?:\.\d+)?/g) || [];
  return matches.map((m) => parseFloat(m)).filter((n) => !isNaN(n));
}

export function evaluateQuestion(question: any, responseText: string) {
  const qType = question.question_type || "mcq";
  const maxMarks = Number(question.marks || 1);
  const correctAnswer = String(question.correct_answer || "").trim();
  const rubric: any[] = question.rubric_criteria || [];
  const resp = (responseText || "").trim();

  if (!resp) {
    return {
      marks_awarded: 0,
      max_marks: maxMarks,
      evaluation_feedback: "No answer submitted.",
      criteria_breakdown: [],
      confidence: 1.0,
      needs_human_review: false,
    };
  }

  if (qType === "mcq") {
    const ok = resp.toUpperCase() === correctAnswer.toUpperCase();
    return {
      marks_awarded: ok ? maxMarks : 0,
      max_marks: maxMarks,
      evaluation_feedback: ok
        ? "Correct! Matches official CBSE Marking Scheme."
        : `Incorrect. Expected option ${correctAnswer}. ${question.explanation || ""}`,
      criteria_breakdown: [
        { criterion: "Correct option selection", awarded: ok ? maxMarks : 0, max_marks: maxMarks, met: ok },
      ],
      confidence: 1.0,
      needs_human_review: false,
    };
  }

  if (qType === "numerical") {
    const expectedNums = extractNumbers(correctAnswer);
    const studentNums = extractNumbers(resp);
    const target = expectedNums[expectedNums.length - 1];
    const finalMatch =
      target !== undefined &&
      studentNums.some((n) => Math.abs(n - target) <= Math.max(0.01, Math.abs(target) * 0.005));

    const respLower = resp.toLowerCase();
    let total = 0;
    const criteria = rubric.map((item) => {
      const cMarks = Number(item.marks || 1);
      const kws: string[] = item.keywords || [];
      const met = item.is_final_answer
        ? finalMatch
        : finalMatch || kws.some((kw) => respLower.includes(String(kw).toLowerCase()));
      const awarded = met ? cMarks : 0;
      total += awarded;
      return { criterion: item.criterion, awarded, max_marks: cMarks, met };
    });

    total = Math.min(Math.round(total * 100) / 100, maxMarks);
    return {
      marks_awarded: total,
      max_marks: maxMarks,
      evaluation_feedback: finalMatch
        ? `Verified numerical accuracy (${correctAnswer}) with step-wise CBSE rubric.`
        : `Final value did not match expected (${correctAnswer}). Partial step-wise marks applied where workings matched.`,
      criteria_breakdown: criteria,
      confidence: finalMatch ? 0.95 : 0.72,
      needs_human_review: !finalMatch && resp.length > 20,
    };
  }

  // Case study / Descriptive
  const respLower = resp.toLowerCase();
  let total = 0;
  const criteria = rubric.map((item) => {
    const cMarks = Number(item.marks || 1);
    const kws: string[] = item.keywords || [];
    const hits = kws.filter((kw) => respLower.includes(String(kw).toLowerCase())).length;
    const met = hits >= Math.max(1, Math.floor(kws.length / 2));
    const awarded = met ? cMarks : hits > 0 ? Math.round(cMarks * 50) / 100 : 0;
    total += awarded;
    return { criterion: item.criterion, awarded, max_marks: cMarks, met };
  });
  total = Math.min(Math.round(total * 100) / 100, maxMarks);
  return {
    marks_awarded: total,
    max_marks: maxMarks,
    evaluation_feedback: `Provisional CBSE rubric score: ${total}/${maxMarks}. Flagged for optional teacher review.`,
    criteria_breakdown: criteria,
    confidence: 0.7,
    needs_human_review: true,
  };
}
