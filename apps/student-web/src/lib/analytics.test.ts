import { describe, expect, it } from "vitest";
import { chapterStats, dueCardList, predictedBand, readiness, streakDays, type AttemptLite, type CardLite, type LessonStateLite } from "./analytics";

const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const attempt = (over: Partial<AttemptLite> = {}): AttemptLite => ({
  question_key: "q-1",
  subject_code: "ACC",
  chapter_key: "acc-npo",
  is_correct: true,
  marks_awarded: 4,
  max_marks: 4,
  created_at: at(0),
  ...over,
});

describe("chapterStats", () => {
  it("computes accuracy and marks from attempts", () => {
    const stats = chapterStats(
      [attempt(), attempt({ is_correct: false, marks_awarded: 0 })],
      [{ chapter_key: "acc-npo", completed: true } satisfies LessonStateLite],
      []
    );
    const s = stats["acc-npo"];
    expect(s.attempts).toBe(2);
    expect(s.correct).toBe(1);
    expect(s.accuracy).toBe(50);
    expect(s.marksEarned).toBe(4);
    expect(s.marksPossible).toBe(8);
    expect(s.completed).toBe(true);
  });

  it("returns zeroed stats for untouched chapters without inventing accuracy", () => {
    const stats = chapterStats([], [], []);
    const first = Object.values(stats)[0];
    expect(first.attempts).toBe(0);
    expect(first.accuracy).toBe(0);
    expect(first.mastery).toBe(0);
  });

  it("keeps mastery inside 0–100", () => {
    const stats = chapterStats(
      Array.from({ length: 20 }, () => attempt()),
      [{ chapter_key: "acc-npo", completed: true }],
      [{ card_key: "c1", chapter_key: "acc-npo", reps: 5, lapses: 0, dueAt: at(-1) }]
    );
    for (const s of Object.values(stats)) {
      expect(s.mastery).toBeGreaterThanOrEqual(0);
      expect(s.mastery).toBeLessThanOrEqual(100);
    }
  });

  it("counts due cards per chapter", () => {
    const cards: CardLite[] = [
      { card_key: "a", chapter_key: "acc-npo", reps: 1, lapses: 0, dueAt: at(2) },
      { card_key: "b", chapter_key: "acc-npo", reps: 1, lapses: 0, dueAt: at(-3) },
    ];
    const stats = chapterStats([], [], cards);
    expect(stats["acc-npo"].dueCards).toBe(1);
  });
});

describe("readiness + prediction", () => {
  it("is 0 with no evidence and bounded at 100", () => {
    const empty = chapterStats([], [], []);
    expect(readiness(empty, ["ACC"]).overall).toBe(0);

    const perfect = chapterStats(
      Array.from({ length: 60 }, () => attempt()),
      Object.keys(empty)
        .filter((k) => k.startsWith("acc-"))
        .map((chapter_key) => ({ chapter_key, completed: true })),
      []
    );
    const score = readiness(perfect, ["ACC"]).overall;
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("maps readiness to a plausible board band", () => {
    const band = predictedBand(80, "ACC");
    expect(band.band).toMatch(/\d+/);
    expect(band.estimate).toBeLessThanOrEqual(band.max);
    expect(predictedBand(0, "ACC").estimate).toBeLessThan(predictedBand(90, "ACC").estimate);
  });
});

describe("streaks and due lists", () => {
  it("counts consecutive days with activity", () => {
    const streak = streakDays([{ created_at: at(0) }, { created_at: at(1) }, { created_at: at(2) }], []);
    expect(streak).toBe(3);
  });

  it("breaks the streak on a missed day", () => {
    const streak = streakDays([{ created_at: at(0) }, { created_at: at(2) }], []);
    expect(streak).toBe(1);
  });

  it("lists only cards that are due", () => {
    const due = dueCardList({
      a: { dueAt: at(1), reps: 2 },
      b: { dueAt: new Date(Date.now() + 86_400_000).toISOString(), reps: 1 },
    });
    expect(due.map((c) => c.card_key)).toEqual(["a"]);
  });
});
