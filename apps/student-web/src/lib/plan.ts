import { CHAPTERS } from "@/content/chapters";
import type { ChapterStat } from "./analytics";
import { addDays, todayKey } from "./utils";

export interface PlannedTask {
  subject_code: string;
  chapter_key: string;
  task_type: "learn" | "revise" | "practice" | "mock" | "flashcards";
  title: string;
  scheduled_date: string;
  planned_minutes: number;
}

const isSelected = (code: string, subjects: string[]) => subjects.length === 0 || subjects.includes(code);

/**
 * Builds a 7-day adaptive plan:
 *  - high-weightage untouched chapters come first (learn)
 *  - chapters with weak accuracy get practice slots
 *  - completed chapters rotate back as spaced revision
 *  - each day ends with a short flashcard block
 */
export function buildWeeklyPlan(opts: {
  dailyMinutes: number;
  subjectCodes: string[];
  stats: Record<string, ChapterStat>;
  startDate?: string;
}): PlannedTask[] {
  const { subjectCodes, stats } = opts;
  const dailyMinutes = Math.max(45, Math.min(600, opts.dailyMinutes || 150));
  const start = opts.startDate ?? todayKey();

  const pool = CHAPTERS.filter((c) => isSelected(c.subject, subjectCodes)).map((c) => {
    const s = stats[c.id];
    const weak = s && s.attempts > 0 ? 100 - s.accuracy : 45;
    const priority = c.marks * 3 + weak - (s?.completed ? 40 : 0) - Math.min(20, s?.attempts ?? 0);
    return { chapter: c, priority, stat: s };
  });
  pool.sort((a, b) => b.priority - a.priority);

  const tasks: PlannedTask[] = [];
  let cursor = 0;

  for (let day = 0; day < 7; day++) {
    const date = todayKey(addDays(start, day));
    let remaining = dailyMinutes;

    // 2–3 focus blocks depending on the daily budget.
    const blocks = dailyMinutes >= 180 ? 3 : dailyMinutes >= 100 ? 2 : 1;

    for (let b = 0; b < blocks && remaining >= 25; b++) {
      const item = pool[cursor % pool.length];
      cursor += 1;
      if (!item) break;
      const minutes = Math.min(remaining - 10, b === 0 ? 60 : 45);
      const s = item.stat;
      const type: PlannedTask["task_type"] = !s?.completed
        ? "learn"
        : s.accuracy < 60
        ? "practice"
        : "revise";
      const verb = type === "learn" ? "Learn" : type === "practice" ? "Practice" : "Revise";
      tasks.push({
        subject_code: item.chapter.subject,
        chapter_key: item.chapter.id,
        task_type: type,
        title: `${verb}: ${item.chapter.title}`,
        scheduled_date: date,
        planned_minutes: Math.max(20, minutes),
      });
      remaining -= minutes;
    }

    if (remaining >= 10) {
      tasks.push({
        subject_code: "ALL",
        chapter_key: "",
        task_type: "flashcards",
        title: "Spaced repetition: clear due flashcards",
        scheduled_date: date,
        planned_minutes: 10,
      });
    }
  }

  return tasks;
}

export function dailyTarget(dailyMinutes: number, tasksToday: { planned_minutes: number }[]) {
  const planned = tasksToday.reduce((s, t) => s + t.planned_minutes, 0);
  return { planned, target: dailyMinutes, pct: dailyMinutes ? Math.min(100, Math.round((planned / dailyMinutes) * 100)) : 0 };
}
