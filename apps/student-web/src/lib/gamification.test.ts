import { describe, expect, it } from "vitest";
import {
  LEVELS,
  coachingLine,
  computeBadges,
  computeXp,
  levelState,
  nextBadge,
  xpForAttempt,
} from "./gamification";

describe("xp", () => {
  it("pays more for harder correct answers and something for effort", () => {
    expect(xpForAttempt(true, "easy")).toBeLessThan(xpForAttempt(true, "hard"));
    expect(xpForAttempt(false, "hard")).toBeGreaterThan(0);
    expect(xpForAttempt(false, "hard")).toBeLessThan(xpForAttempt(true, "easy"));
  });

  it("adds up attempts, minutes, lessons, cards and mocks", () => {
    const xp = computeXp({
      attempts: [
        { is_correct: true, max_marks: 1 },
        { is_correct: false, max_marks: 6 },
      ],
      sessions: [{ duration_minutes: 60 }],
      completedLessons: 2,
      reviewedCards: 5,
      exams: 1,
    });
    // 12 (easy correct) + 16 (hard wrong pays 3? no: hard tier, wrong → 3) + 60 + 90 + 30 + 120
    expect(xp).toBe(12 + 3 + 60 + 2 * 45 + 5 * 6 + 120);
  });

  it("gives nothing to a student who has not started", () => {
    expect(computeXp({ attempts: [], sessions: [], completedLessons: 0, reviewedCards: 0, exams: 0 })).toBe(0);
  });
});

describe("levels", () => {
  it("climbs through every tier", () => {
    expect(levelState(0).name).toBe(LEVELS[0].name);
    expect(levelState(LEVELS[1].min).name).toBe(LEVELS[1].name);
    expect(levelState(999999).index).toBe(LEVELS.length - 1);
    expect(levelState(999999).progress).toBe(100);
    expect(levelState(999999).nextName).toBeNull();
  });

  it("keeps progress and distance sane in the middle of a tier", () => {
    const mid = LEVELS[2].min + (LEVELS[3].min - LEVELS[2].min) / 2;
    const state = levelState(mid);
    expect(state.progress).toBe(50);
    expect(state.toNext).toBe(Math.round((LEVELS[3].min - LEVELS[2].min) / 2));
  });
});

describe("badges", () => {
  const base = {
    attempts: 0,
    correct: 0,
    streak: 0,
    coveragePct: 0,
    diagnosticTaken: false,
    exams: 0,
    activeDays: 0,
    minutes: 0,
  };

  it("earns the first badge on the first answer and nothing before that", () => {
    expect(computeBadges(base).find((b) => b.id === "first-step")?.earned).toBe(false);
    expect(computeBadges({ ...base, attempts: 1 }).find((b) => b.id === "first-step")?.earned).toBe(true);
  });

  it("puts earned badges first and suggests a reachable next one", () => {
    const badges = computeBadges({ ...base, attempts: 30, correct: 27, streak: 3, coveragePct: 30, diagnosticTaken: true });
    expect(badges[0].earned).toBe(true);
    const next = nextBadge(badges);
    expect(next).not.toBeNull();
    expect(next!.earned).toBe(false);
    expect(next!.progress).toBeGreaterThan(0);
  });

  it("only awards the accuracy badge once there is enough evidence", () => {
    const few = computeBadges({ ...base, attempts: 20, correct: 20 });
    expect(few.find((b) => b.id === "sharp")?.earned).toBe(false);
    const many = computeBadges({ ...base, attempts: 60, correct: 51 });
    expect(many.find((b) => b.id === "sharp")?.earned).toBe(true);
  });

  it("never reports progress outside 0–100", () => {
    for (const b of computeBadges({ ...base, attempts: 500, correct: 500, streak: 90, coveragePct: 100, minutes: 99999, activeDays: 14, exams: 12 })) {
      expect(b.progress).toBeGreaterThanOrEqual(0);
      expect(b.progress).toBeLessThanOrEqual(100);
    }
  });
});

describe("coaching line", () => {
  const base = { hour: 10, streak: 0, minutesToday: 0, target: 180, hasPlan: true };

  it("asks for the diagnostic before anything else when there is no plan", () => {
    expect(coachingLine({ ...base, hasPlan: false })).toMatch(/readiness/i);
  });

  it("changes with the hour and with progress", () => {
    expect(coachingLine({ ...base, hour: 9 })).toMatch(/before lunch/i);
    expect(coachingLine({ ...base, hour: 15 })).toMatch(/twenty/i);
    expect(coachingLine({ ...base, hour: 21 })).toMatch(/evening/i);
    expect(coachingLine({ ...base, minutesToday: 60 })).toMatch(/%/);
    expect(coachingLine({ ...base, minutesToday: 100 })).toMatch(/target/i);
    expect(coachingLine({ ...base, minutesToday: 180, streak: 9 })).toMatch(/streak/i);
  });
});
