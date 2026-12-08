import { describe, expect, it } from "vitest";
import { buildDiagnosticPaper } from "./diagnostic-bank";
import {
  blueprintFor,
  buildDiagnosticPlan,
  levelFor,
  scoreDiagnostic,
  type DiagnosticAnswer,
  type DiagnosticItem,
} from "./diagnostic";
import { addDays, todayKey } from "./utils";

const item = (over: Partial<DiagnosticItem> & Pick<DiagnosticItem, "id" | "skill">): DiagnosticItem => ({
  subject: "ACC",
  chapterId: "acc-analysis",
  difficulty: "medium",
  prompt: "Prompt",
  options: ["a", "b", "c", "d"],
  correctIndex: 0,
  explanation: "Because.",
  seconds: 30,
  ...over,
});

const answer = (id: string, choice: number | null, seconds = 30): DiagnosticAnswer => ({ itemId: id, choice, seconds });

describe("blueprint", () => {
  it("keeps the paper the same size whatever the subject count", () => {
    expect(blueprintFor(9).items).toBe(36);
    expect(blueprintFor(6).items).toBe(30);
    expect(blueprintFor(6).perSubject).toBe(5);
  });

  it("asks every skill at least once per subject", () => {
    const { skills } = blueprintFor(6);
    expect(new Set(skills)).toEqual(new Set(["recall", "concept", "application", "analysis"]));
  });
});

describe("paper builder", () => {
  const subjects = ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"];

  it("covers every selected subject and never repeats an item", () => {
    const paper = buildDiagnosticPaper({ subjects, seed: 42 });
    expect(new Set(paper.items.map((i) => i.subject))).toEqual(new Set(subjects));
    expect(new Set(paper.items.map((i) => i.id)).size).toBe(paper.items.length);
    expect(paper.uncovered).toEqual([]);
  });

  it("is deterministic for a seed and differs across seeds", () => {
    const a = buildDiagnosticPaper({ subjects, seed: 7 }).items.map((i) => i.id).join(",");
    const b = buildDiagnosticPaper({ subjects, seed: 7 }).items.map((i) => i.id).join(",");
    const c = buildDiagnosticPaper({ subjects, seed: 99 }).items.map((i) => i.id).join(",");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("honours the quick mode and the full nine-subject blueprint", () => {
    expect(buildDiagnosticPaper({ subjects, mode: "quick" }).items.length).toBe(subjects.length * 3);
    const all = buildDiagnosticPaper({ subjects: [], seed: 1 });
    expect(all.items.length).toBe(36);
    expect(all.subjects.length).toBe(9);
  });

  it("has a real item bank for every subject and skill", () => {
    const all = buildDiagnosticPaper({ subjects: [], seed: 3 });
    for (const code of all.subjects) {
      const skills = new Set(all.items.filter((i) => i.subject === code).map((i) => i.skill));
      expect(skills.size, `${code} covers ${[...skills].join(",")}`).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("scoring", () => {
  const paper = [
    item({ id: "a", skill: "recall", difficulty: "easy" }),
    item({ id: "b", skill: "application", difficulty: "medium", chapterId: "acc-npo" }),
    item({ id: "c", skill: "analysis", difficulty: "hard" }),
  ];

  it("gives 100 to a perfect paper and names the top level", () => {
    const r = scoreDiagnostic(paper, [answer("a", 0), answer("b", 0), answer("c", 0)]);
    expect(r.score).toBe(100);
    expect(r.level.name).toBe("Board-ready");
    expect(r.gaps).toEqual([]);
    expect(r.confidence).toBe("high");
  });

  it("counts blanks as wrong, like the board does", () => {
    const r = scoreDiagnostic(paper, [answer("a", 0), answer("b", null), answer("c", null)]);
    // easy weight 0.85 of a 0.85 + 1 + 1.2 = 3.05 total
    expect(r.score).toBe(Math.round((0.85 / 3.05) * 100));
    expect(r.answered).toBe(1);
    expect(r.confidence).toBe("low");
  });

  it("reports the chapter behind each miss, weighted by its marks", () => {
    const r = scoreDiagnostic(paper, [answer("a", 0), answer("b", 2), answer("c", 1)]);
    const ids = r.gaps.map((g) => g.chapterId);
    expect(ids).toContain("acc-npo");
    expect(ids).toContain("acc-analysis");
    expect(r.gaps[0].weight).toBeGreaterThan(0);
  });

  it("surfaces a pace risk only when answers are slow", () => {
    const fast = scoreDiagnostic(paper, [answer("a", 0, 10), answer("b", 0, 12), answer("c", 0, 14)]);
    const slow = scoreDiagnostic(paper, [answer("a", 0, 120), answer("b", 0, 130), answer("c", 0, 140)]);
    expect(fast.pace.verdict).toBe("ahead");
    expect(slow.pace.verdict).toBe("slow");
  });

  it("never produces a score outside 0–100", () => {
    const r = scoreDiagnostic(paper, []);
    expect(r.score).toBe(0);
    expect(r.band.low).toBeGreaterThanOrEqual(0);
    expect(r.band.high).toBeLessThanOrEqual(100);
  });
});

describe("level thresholds", () => {
  it("moves up at the documented boundaries", () => {
    expect(levelFor(0).name).toBe("Foundation");
    expect(levelFor(39).name).toBe("Foundation");
    expect(levelFor(40).name).toBe("Developing");
    expect(levelFor(60).name).toBe("Secure");
    expect(levelFor(78).name).toBe("Advanced");
    expect(levelFor(100).name).toBe("Board-ready");
  });
});

describe("plan", () => {
  const sourcePaper = buildDiagnosticPaper({ subjects: ["ACC", "BST", "ECO"], seed: 11 });
  const wrong: DiagnosticAnswer[] = sourcePaper.items.map((i) => answer(i.id, (i.correctIndex + 1) % 4, 40));
  const result = scoreDiagnostic(sourcePaper.items, wrong);

  it("writes the full window, starting today", () => {
    const plan = buildDiagnosticPlan(result, { dailyMinutes: 180, startDate: "2027-01-05", days: 14 });
    expect(plan[0].scheduled_date).toBe("2027-01-05");
    expect(plan.at(-1)!.scheduled_date).toBe(todayKey(addDays("2027-01-05", 13)));
    expect(new Set(plan.map((p) => p.scheduled_date)).size).toBe(14);
  });

  it("repairs real chapters, includes timed sections and daily flashcards", () => {
    const plan = buildDiagnosticPlan(result, { dailyMinutes: 180 });
    expect(plan.some((p) => p.task_type === "mock")).toBe(true);
    expect(new Set(plan.map((p) => p.scheduled_date)).size).toBeGreaterThanOrEqual(14);
    const chapterTasks = plan.filter((p) => p.chapter_key);
    expect(chapterTasks.length).toBeGreaterThan(10);
    expect(chapterTasks.every((p) => p.subject_code !== "ALL")).toBe(true);
  });

  it("keeps each day inside the student's budget", () => {
    const plan = buildDiagnosticPlan(result, { dailyMinutes: 90 });
    const byDay = new Map<string, number>();
    for (const task of plan) byDay.set(task.scheduled_date, (byDay.get(task.scheduled_date) ?? 0) + task.planned_minutes);
    for (const [, minutes] of byDay) expect(minutes).toBeLessThanOrEqual(100);
  });

  it("is deterministic", () => {
    const a = JSON.stringify(buildDiagnosticPlan(result, { dailyMinutes: 150, startDate: "2027-02-01" }));
    const b = JSON.stringify(buildDiagnosticPlan(result, { dailyMinutes: 150, startDate: "2027-02-01" }));
    expect(a).toBe(b);
  });
});

describe("diagnostic persistence helpers", () => {
  it("recognises diagnostic runs and keeps them out of mock statistics", async () => {
    const { isDiagnosticExam, latestDiagnostic, mocksOnly, DIAGNOSTIC_TITLE } = await import("./diagnostic");
    const exams = [
      { title: DIAGNOSTIC_TITLE, results: { result: { version: 1, score: 61 } } },
      { title: "Half-yearly mock", results: { result: { version: 1, score: 80 } } },
    ];
    expect(isDiagnosticExam(exams[0])).toBe(true);
    expect(isDiagnosticExam(exams[1])).toBe(false);
    expect(mocksOnly(exams)).toHaveLength(1);
    expect(latestDiagnostic(exams)?.score).toBe(61);
    expect(latestDiagnostic([exams[1]])).toBeNull();
  });
});
