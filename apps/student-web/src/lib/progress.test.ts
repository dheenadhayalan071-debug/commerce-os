import { describe, expect, it } from "vitest";
import {
  CHEST_XP,
  dailyQuests,
  daySeed,
  nextStreakMilestone,
  personalRecords,
  questChest,
  questsEarned,
  streakStrip,
  weekCompare,
  type QuestInputs,
} from "./progress";

const empty: QuestInputs = {
  minutes: 0,
  questions: 0,
  correct: 0,
  cards: 0,
  chapters: 0,
  papers: 0,
  date: "2026-12-10",
};

/** Some days rotate the quality quest to a timed paper; find a date that asks for accuracy. */
function accuracyDate() {
  for (let day = 1; day <= 31; day += 1) {
    const date = `2026-12-${String(day).padStart(2, "0")}`;
    if (dailyQuests({ ...empty, date }).some((q) => q.id === "accuracy")) return date;
  }
  throw new Error("no accuracy day in December");
}

describe("daySeed", () => {
  it("is stable for a date and differs across days", () => {
    expect(daySeed("2026-12-10")).toBe(daySeed("2026-12-10"));
    expect(daySeed("2026-12-10")).not.toBe(daySeed("2026-12-11"));
  });
});

describe("dailyQuests", () => {
  it("always returns three distinct quests", () => {
    const quests = dailyQuests(empty);
    expect(quests).toHaveLength(3);
    expect(new Set(quests.map((q) => q.id)).size).toBe(3);
    expect(quests.map((q) => q.id)).toContain("minutes");
  });

  it("is deterministic within a day and varies across days", () => {
    const a = dailyQuests(empty).map((q) => `${q.id}:${q.need}`);
    const b = dailyQuests(empty).map((q) => `${q.id}:${q.need}`);
    expect(a).toEqual(b);

    const week = new Set(
      Array.from({ length: 7 }, (_, i) => dailyQuests({ ...empty, date: `2026-12-1${i}` }).map((q) => `${q.id}:${q.need}`).join("|"))
    );
    expect(week.size).toBeGreaterThan(1);
  });

  it("never counts progress beyond the target", () => {
    const quests = dailyQuests({ ...empty, minutes: 500, questions: 500, correct: 500, cards: 500, chapters: 5 });
    for (const quest of quests) expect(quest.have).toBeLessThanOrEqual(quest.need);
  });

  it("marks the time quest done only at the target", () => {
    const need = dailyQuests(empty).find((q) => q.id === "minutes")!.need;
    expect(dailyQuests({ ...empty, minutes: need - 1 }).find((q) => q.id === "minutes")!.done).toBe(false);
    expect(dailyQuests({ ...empty, minutes: need }).find((q) => q.id === "minutes")!.done).toBe(true);
  });

  it("gates the accuracy quest on both volume and accuracy", () => {
    const date = accuracyDate();
    const need = dailyQuests({ ...empty, date }).find((q) => q.id === "accuracy")!.need;

    // 9 questions at 100% is not the quest — volume is part of it.
    const thin = dailyQuests({ ...empty, date, questions: 9, correct: 9 }).find((q) => q.id === "accuracy")!;
    expect(thin.done).toBe(false);

    const sharp = dailyQuests({ ...empty, date, questions: 12, correct: 12 }).find((q) => q.id === "accuracy")!;
    expect(sharp.done).toBe(true);

    const sloppy = dailyQuests({ ...empty, date, questions: 12, correct: Math.floor((need - 5) / 100 * 12) }).find(
      (q) => q.id === "accuracy"
    )!;
    expect(sloppy.done).toBe(false);
  });

  it("rewards a chest only when every quest is done", () => {
    const partial = dailyQuests({ ...empty, minutes: 999 });
    expect(questChest(partial).unlocked).toBe(false);
    expect(questsEarned(partial)).toBeGreaterThan(0);

    const all = dailyQuests({ ...empty, minutes: 999, questions: 999, correct: 999, cards: 999, chapters: 9 }).map((q) => ({
      ...q,
      done: true,
    }));
    const chest = questChest(all);
    expect(chest.unlocked).toBe(true);
    expect(chest.xp).toBe(CHEST_XP);
    expect(questsEarned(all)).toBe(all.reduce((s, q) => s + q.xp, 0) + CHEST_XP);
  });
});

describe("streakStrip", () => {
  it("ends on today and marks active, missed and today", () => {
    const days = streakStrip(["2026-12-09", "2026-12-10"], "2026-12-10", 7);
    expect(days).toHaveLength(7);
    expect(days[6].date).toBe("2026-12-10");
    expect(days[6].state).toBe("done");
    expect(days[5].state).toBe("done");
    expect(days[4].state).toBe("missed");
  });

  it("labels the weekday of each day", () => {
    const days = streakStrip([], "2026-12-10", 7);
    // 2026-12-10 is a Thursday.
    expect(days[6].label).toBe("T");
    expect(days[0].label).toBe("F");
  });
});

describe("nextStreakMilestone", () => {
  it("points at the next milestone and the distance to it", () => {
    expect(nextStreakMilestone(0)).toEqual({ target: 3, remaining: 3 });
    expect(nextStreakMilestone(5)).toEqual({ target: 7, remaining: 2 });
    expect(nextStreakMilestone(100)).toBeNull();
  });
});

describe("personalRecords", () => {
  it("reports best day, longest run and best paper from real history", () => {
    const rows = personalRecords({
      sessions: [
        { duration_minutes: 40, created_at: "2026-12-01T10:00:00Z" },
        { duration_minutes: 80, created_at: "2026-12-02T10:00:00Z" },
        { duration_minutes: 20, created_at: "2026-12-02T18:00:00Z" },
      ],
      attempts: [
        { is_correct: true, created_at: "2026-12-01T10:00:00Z" },
        { is_correct: true, created_at: "2026-12-01T10:05:00Z" },
        { is_correct: false, created_at: "2026-12-01T10:09:00Z" },
        { is_correct: true, created_at: "2026-12-01T10:12:00Z" },
      ],
      exams: [{ percentage: 61 }, { percentage: 74 }],
    });

    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId.day.value).toBe("100 min");
    expect(byId.run.value).toBe("2");
    expect(byId.paper.value).toBe("74%");
    expect(byId.answered.value).toBe("4");
  });

  it("shows nothing rather than zeros for an empty history", () => {
    expect(personalRecords({ sessions: [], attempts: [], exams: [] })).toEqual([]);
  });
});

describe("weekCompare", () => {
  it("compares the last seven days with the seven before", () => {
    const weekly = Array.from({ length: 14 }, (_, i) => ({
      date: `2026-12-${String(i + 1).padStart(2, "0")}`,
      minutes: i < 7 ? 60 : 90,
    }));
    const result = weekCompare(weekly);
    expect(result.lastWeek).toBe(420);
    expect(result.thisWeek).toBe(630);
    expect(result.deltaPct).toBe(50);
    expect(result.verdict).toMatch(/up 50%/i);
  });

  it("does not invent a percentage in the first week", () => {
    const result = weekCompare([{ date: "2026-12-10", minutes: 45 }]);
    expect(result.deltaPct).toBeNull();
    expect(result.verdict).toMatch(/baseline/i);
  });
});
