import { describe, expect, it } from "vitest";
import { buildRoadmap, dayState, missedDayCount, missedMinutes, type RoadmapDay } from "./roadmap";
import { addDays, dayKey } from "./utils";

const TODAY = "2026-12-07";
const EXAM = "2027-02-16";

const base = {
  today: TODAY,
  examDate: EXAM,
  dailyMinutes: 180,
  subjectCodes: ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"],
  stats: {},
  dueCards: 12,
};

const allTasks = (days: RoadmapDay[]) => days.flatMap((d) => d.tasks);

describe("buildRoadmap — structure", () => {
  it("creates exactly one checkpoint day per remaining day", () => {
    const days = buildRoadmap(base);
    expect(days).toHaveLength(71);
    expect(days[0].date).toBe(TODAY);
    expect(days.at(-1)!.date).toBe("2027-02-15");
  });

  it("never schedules a task on a different day than its checklist", () => {
    for (const day of buildRoadmap(base)) {
      for (const task of day.tasks) expect(task.scheduled_date).toBe(day.date);
    }
  });

  it("gives every task positive minutes and XP", () => {
    for (const task of allTasks(buildRoadmap(base))) {
      expect(task.planned_minutes).toBeGreaterThan(0);
      expect(task.xp).toBeGreaterThan(0);
    }
  });

  it("caps a normal day at the daily budget (debt days may add up to +35%)", () => {
    for (const day of buildRoadmap(base)) {
      expect(day.planned).toBeLessThanOrEqual(day.budget);
      expect(day.budget).toBeLessThanOrEqual(base.dailyMinutes);
    }
  });

  it("keeps learn blocks to 75 minutes so a day has variety", () => {
    const learns = allTasks(buildRoadmap(base)).filter((t) => t.task_type === "learn");
    expect(learns.length).toBeGreaterThan(30);
    for (const t of learns) expect(t.planned_minutes).toBeLessThanOrEqual(75);
  });
});

describe("buildRoadmap — phases", () => {
  const days = buildRoadmap(base);

  it("enters peak phase for the last 21 days and final week for the last 7", () => {
    expect(days.at(-1)!.phase).toBe("final");
    expect(days.at(-8)!.phase).toBe("peak");
    expect(days.at(-21)!.phase).toBe("peak"); // 21 days left
    expect(days.at(-22)!.phase).toBe("consolidation"); // 22 days left
  });

  it("stops introducing new chapters once the peak phase starts", () => {
    const peakAndFinal = days.filter((d) => d.phase === "peak" || d.phase === "final");
    expect(peakAndFinal.length).toBeGreaterThan(0);
    expect(allTasks(peakAndFinal).some((t) => t.task_type === "learn")).toBe(false);
  });

  it("keeps the last two days light — no full mock the night before", () => {
    const lastTwo = days.slice(-2);
    for (const day of lastTwo) {
      expect(day.tasks.some((t) => t.task_type === "mock")).toBe(false);
      expect(day.planned).toBeLessThanOrEqual(day.budget);
    }
  });
});

describe("buildRoadmap — missed-day repair", () => {
  it("spreads debt over the first three days and never beyond +35%", () => {
    const days = buildRoadmap({ ...base, debt: 900 });
    const cap = Math.round(base.dailyMinutes * 0.35);
    expect(days[0].carried).toBe(cap);
    expect(days[1].carried).toBe(cap);
    expect(days[2].carried).toBe(cap);
    expect(days[3].carried).toBe(0);
    for (const d of days.slice(0, 3)) expect(d.budget).toBe(base.dailyMinutes + cap);
  });

  it("is unaffected when there is no debt", () => {
    const days = buildRoadmap(base);
    expect(days.every((d) => d.carried === 0)).toBe(true);
  });

  it("does not compound debt into a runaway week", () => {
    const days = buildRoadmap({ ...base, debt: 10_000 });
    for (const d of days) expect(d.budget).toBeLessThanOrEqual(Math.round(base.dailyMinutes * 1.5));
  });
});

describe("buildRoadmap — personalisation", () => {
  it("only schedules the subjects the student selected", () => {
    const days = buildRoadmap({ ...base, subjectCodes: ["ACC", "BST"] });
    const subjects = new Set(allTasks(days).map((t) => t.subject_code).filter((s) => s !== "ALL" && s !== "MIX"));
    expect([...subjects].sort()).toEqual(["ACC", "BST"]);
  });

  it("finishes the plan at the exam date even when the student starts mid-year", () => {
    const start = "2027-02-01";
    const days = buildRoadmap({ ...base, today: start });
    expect(days).toHaveLength(15);
    expect(days.at(-1)!.date).toBe(dayKey(addDays(start, 14)));
  });

  it("never emits a day without at least one task", () => {
    for (const day of buildRoadmap(base)) expect(day.tasks.length).toBeGreaterThan(0);
  });
});

describe("day state and debt accounting", () => {
  const today = "2026-12-10";

  it("classifies past, today, future and empty days", () => {
    const day = (date: string): RoadmapDay => ({
      date,
      index: 0,
      week: 1,
      phase: "foundation",
      budget: 180,
      planned: 100,
      carried: 0,
      tasks: [],
    });

    const shows = (statuses: string[]) => statuses.map((status) => ({ status }));

    expect(dayState(day("2026-12-09"), shows(["completed", "completed"]), today)).toBe("done");
    expect(dayState(day("2026-12-09"), shows(["completed", "pending"]), today)).toBe("partial");
    expect(dayState(day("2026-12-09"), shows([]), today)).toBe("rest");
    expect(dayState(day("2026-12-09"), shows(["pending"]), today)).toBe("missed");
    expect(dayState(day(today), shows(["pending"]), today)).toBe("today");
    expect(dayState(day("2026-12-12"), shows(["pending"]), today)).toBe("upcoming");
  });

  it("sums only the unfinished work from past days", () => {
    const tasks = [
      { scheduled_date: "2026-12-08", status: "pending", planned_minutes: 45 },
      { scheduled_date: "2026-12-08", status: "completed", planned_minutes: 30 },
      { scheduled_date: "2026-12-09", status: "pending", planned_minutes: 15 },
      { scheduled_date: "2026-12-10", status: "pending", planned_minutes: 60 },
    ];
    expect(missedMinutes(tasks, today)).toBe(60);
    expect(missedDayCount(tasks, today)).toBe(2);
  });
});
