import { CHAPTERS } from "@/content/chapters";
import type { Chapter } from "@/content/types";
import type { ChapterStat } from "./analytics";
import { addDays, clamp, dayKey, daysBetween, todayKey } from "./utils";

/* ------------------------------------------------------------------------- */
/* Types                                                                      */
/* ------------------------------------------------------------------------- */

export type TaskKind = "learn" | "practice" | "revise" | "flashcards" | "mock" | "pyq";
export type Phase = "foundation" | "consolidation" | "peak" | "final";

export interface PlannedTask {
  key: string;
  subject_code: string;
  chapter_key: string;
  task_type: TaskKind;
  title: string;
  goal?: string;
  scheduled_date: string;
  planned_minutes: number;
  xp: number;
}

export interface RoadmapDay {
  date: string;
  index: number;
  week: number;
  phase: Phase;
  budget: number;
  planned: number;
  carried: number;
  note?: string;
  milestone?: string;
  tasks: PlannedTask[];
}

export interface RoadmapInput {
  examDate: string;
  dailyMinutes: number;
  subjectCodes: string[];
  stats: Record<string, ChapterStat>;
  dueCards?: number;
  today?: string;
  /** Minutes of unfinished work from missed days. */
  debt?: number;
  horizonDays?: number;
}

export const PHASE_META: Record<Phase, { label: string; blurb: string; short: string }> = {
  foundation: {
    label: "Foundation",
    short: "FND",
    blurb: "Learn every high-weightage chapter once, with a practice block the same day.",
  },
  consolidation: {
    label: "Consolidation",
    short: "CON",
    blurb: "Finish the syllabus, then convert learning into marks with timed question sets.",
  },
  peak: {
    label: "Peak",
    short: "PEAK",
    blurb: "No new chapters. Revision, full papers and error correction only.",
  },
  final: {
    label: "Final week",
    short: "FIN",
    blurb: "Formula sheets, PYQs and sleep — protect the marks you already have.",
  },
};

export const KIND_META: Record<TaskKind, { label: string; verb: string }> = {
  learn: { label: "Learn", verb: "Learn" },
  practice: { label: "Practice", verb: "Practice" },
  revise: { label: "Revise", verb: "Revise" },
  flashcards: { label: "Flashcards", verb: "Recall" },
  mock: { label: "Mock", verb: "Sit" },
  pyq: { label: "PYQ", verb: "Solve" },
};

/* ------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* ------------------------------------------------------------------------- */

interface Ranked {
  chapter: Chapter;
  stat?: ChapterStat;
  mastery: number;
  accuracy: number;
  attempts: number;
  completed: boolean;
  priority: number;
}

function rank(subjectCodes: string[], stats: Record<string, ChapterStat>): Ranked[] {
  const inScope = (code: string) => subjectCodes.length === 0 || subjectCodes.includes(code);
  return CHAPTERS.filter((c) => inScope(c.subject))
    .map((chapter) => {
      const stat = stats[chapter.id];
      const mastery = stat?.mastery ?? 0;
      const accuracy = stat?.accuracy ?? 0;
      const attempts = stat?.attempts ?? 0;
      const completed = !!stat?.completed;
      // Board marks dominate; untouched and inaccurate chapters float up.
      const priority =
        chapter.marks * (1 - mastery / 100) * 2 +
        (completed ? 0 : 10) +
        (attempts === 0 ? 4 : 0) +
        Math.max(0, 65 - accuracy) * 0.3;
      return { chapter, stat, mastery, accuracy, attempts, completed, priority };
    })
    .sort((a, b) => b.priority - a.priority || a.chapter.id.localeCompare(b.chapter.id));
}

function phaseFor(index: number, total: number): Phase {
  const left = total - index;
  if (left <= 7) return "final";
  if (left <= 21) return "peak";
  return index < total * 0.4 ? "foundation" : "consolidation";
}

function shortTitle(chapter: Chapter, max = 46) {
  return chapter.title.length > max ? `${chapter.title.slice(0, max - 1)}…` : chapter.title;
}

/* ------------------------------------------------------------------------- */
/* Engine                                                                     */
/* ------------------------------------------------------------------------- */

/**
 * Builds a deterministic day-by-day roadmap from today to the board exam.
 *
 * Rules (visible to students in the UI):
 *  1. Highest `marks × (1 − mastery)` chapters are scheduled first, never two
 *     chapters of the same subject back to back.
 *  2. Every learn block is followed by practice (same or next day) and a spaced
 *     revision pass, so learning converts into marks.
 *  3. The last 21 days contain no new chapters; the last 7 are PYQ + formula only.
 *  4. Missed minutes (`debt`) are redistributed across the next three days with a
 *     hard cap of +35% of the daily budget — the plan bends, it does not break.
 *  5. Every seventh day is a checkpoint with a timed paper.
 */
export function buildRoadmap(input: RoadmapInput): RoadmapDay[] {
  const today = input.today ?? todayKey();
  const examDate = input.examDate || "2027-02-16";
  const rawDays = daysBetween(today, examDate);
  const total = clamp(rawDays, 1, input.horizonDays ?? 140);
  const dailyMinutes = clamp(Math.round(input.dailyMinutes || 180), 45, 480);
  const debt = Math.max(0, input.debt ?? 0);
  const dueCards = input.dueCards ?? 0;

  const ranked = rank(input.subjectCodes, input.stats);
  const learnPool = ranked.filter((r) => !r.completed || r.mastery < 55);
  const practicePool = ranked.filter((r) => !r.completed || r.attempts < 3 || r.accuracy < 70);
  const revisePool = [...ranked].sort((a, b) => a.mastery - b.mastery || b.chapter.marks - a.chapter.marks);

  let learnCursor = 0;
  let practiceCursor = 0;
  let reviseCursor = 0;
  let lastSubject: string | null = null;

  const takeFrom = (pool: Ranked[], cursorName: "learn" | "practice" | "revise", skipSubjects: boolean): Ranked | null => {
    if (!pool.length) return null;
    const cursor = cursorName === "learn" ? learnCursor : cursorName === "practice" ? practiceCursor : reviseCursor;
    let picked: Ranked | null = null;
    for (let k = 0; k < pool.length; k++) {
      const candidate = pool[(cursor + k) % pool.length];
      if (!skipSubjects || !lastSubject || candidate.chapter.subject !== lastSubject) {
        picked = candidate;
        if (cursorName === "learn") learnCursor = (cursor + k + 1) % pool.length;
        else if (cursorName === "practice") practiceCursor = (cursor + k + 1) % pool.length;
        else reviseCursor = (cursor + k + 1) % pool.length;
        break;
      }
    }
    if (!picked) {
      picked = pool[cursor % pool.length];
      if (cursorName === "learn") learnCursor = (cursor + 1) % pool.length;
      else if (cursorName === "practice") practiceCursor = (cursor + 1) % pool.length;
      else reviseCursor = (cursor + 1) % pool.length;
    }
    lastSubject = picked.chapter.subject;
    return picked;
  };

  const learnedRecent: string[] = [];
  const recentRevise: string[] = [];
  let sameDayLearned: string[] = [];

  /** Prefer delayed recall of what was actually learned 2–3 days ago. */
  const pickReviseTarget = (): Ranked | null => {
    const candidates = learnedRecent
      .map((id) => ranked.find((r) => r.chapter.id === id))
      .filter((r): r is Ranked => !!r && !recentRevise.includes(r.chapter.id));
    // Recall yesterday's learning before today's — that is what builds retention.
    const preferred = candidates.filter((r) => !sameDayLearned.includes(r.chapter.id));
    const pool = preferred.length ? preferred : candidates;
    if (pool.length) {
      const chosen = pool[pool.length - 1];
      recentRevise.push(chosen.chapter.id);
      if (recentRevise.length > 4) recentRevise.shift();
      lastSubject = chosen.chapter.subject;
      return chosen;
    }
    return takeFrom(revisePool, "revise", true);
  };

  const days: RoadmapDay[] = [];

  for (let index = 0; index < total; index++) {
    const date = dayKey(addDays(today, index));
    const phase = phaseFor(index, total);
    const left = total - index;
    sameDayLearned = [];
    const carried = index < 3 ? Math.min(Math.round(debt / 3), Math.round(dailyMinutes * 0.35)) : 0;
    const budget = clamp(dailyMinutes + carried, dailyMinutes, Math.round(dailyMinutes * 1.5));
    const tasks: PlannedTask[] = [];
    let remaining = budget;

    const push = (kind: TaskKind, minutes: number, opts: { chapter?: Chapter; subject?: string; title?: string; goal?: string }) => {
      const mins = Math.max(10, Math.round(minutes));
      if (mins > remaining && tasks.length > 0) return;
      const chapter = opts.chapter;
      const subject = opts.subject ?? chapter?.subject ?? "ALL";
      tasks.push({
        key: `${date}-${tasks.length}-${chapter?.id ?? kind}`,
        subject_code: subject,
        chapter_key: chapter?.id ?? "",
        task_type: kind,
        title: opts.title ?? (chapter ? `${KIND_META[kind].verb}: ${shortTitle(chapter)}` : KIND_META[kind].label),
        goal: opts.goal,
        scheduled_date: date,
        planned_minutes: mins,
        xp: Math.max(5, Math.round(mins / 2)),
      });
      remaining -= mins;
    };

    /* ------------------------- final week ------------------------- */
    if (phase === "final") {
      const subject = takeFrom(practicePool, "practice", false)?.chapter.subject ?? takeFrom(revisePool, "revise", false)?.chapter.subject ?? "ACC";
      const eve = left <= 2;
      if (eve) {
        push("revise", Math.min(remaining, 45), {
          subject,
          title: `Formula & trap sheet: ${subject}`,
          goal: "Read your own sheet only. Nothing new the night before an exam.",
        });
        if (remaining >= 20) {
          push("pyq", 25, {
            subject,
            title: "Skim one PYQ section — eyes only",
            goal: "You are pattern-matching, not practising. Stop while it still feels easy.",
          });
        }
        if (remaining >= 10) push("flashcards", 10, { subject: "ALL", title: "Recall: 10 easy cards" });
      } else if (index % 2 === 0) {
        push("mock", Math.min(remaining, dailyMinutes >= 150 ? 150 : 90), {
          subject,
          title: `Full paper: ${subject} — sit the 3-hour board paper`,
          goal: "No notes. Timer on. Mark with the scheme afterwards — the review is the learning.",
        });
      } else {
        push("pyq", Math.min(remaining, 70), {
          subject,
          title: "PYQ: one section under exam timer",
          goal: "Previous-year questions from the last three sessions, same handwriting speed you will use in February.",
        });
      }
      if (!eve && remaining >= 20) {
        push("revise", Math.min(remaining, 25), {
          subject,
          title: `Formula & trap sheet: ${subject}`,
          goal: "Read only the sheet you wrote yourself. Nothing new today.",
        });
      }
      if (!eve && remaining >= 10 && dueCards > 0) {
        push("flashcards", 10, { subject: "ALL", title: `Recall: ${Math.min(dueCards, 24)} due cards`, goal: "Recall before reveal — recognition is not memory." });
      }
      days.push({
        date,
        index,
        week: Math.floor(index / 7) + 1,
        phase,
        budget,
        planned: budget - remaining,
        carried,
        milestone: left === 7 ? "Final week begins — no new chapters from here" : left === 1 ? "Exam eve: pack, sleep by 10:30" : undefined,
        note: carried ? `+${carried} min rescued from missed days` : undefined,
        tasks,
      });
      continue;
    }

    /* ------------------------- peak phase ------------------------- */
    if (phase === "peak") {
      const isPaperDay = index % 3 === 0;
      const target = pickReviseTarget();
      if (isPaperDay) {
        push("mock", Math.min(remaining, dailyMinutes >= 150 ? 120 : 75), {
          subject: target?.chapter.subject ?? "ACC",
          title: `Sectional mock: ${target?.chapter.subject ?? "Mixed"} — timed`,
          goal: "Sit it cold, then log every dropped mark in the Mistakes drill.",
        });
      } else if (target) {
        push("revise", Math.min(remaining, 40), {
          chapter: target.chapter,
          goal: target.chapter.keyPoints[0],
        });
        if (remaining >= 30) {
          const second = pickReviseTarget();
          if (second) push("revise", Math.min(remaining, 30), { chapter: second.chapter, goal: second.chapter.keyPoints[0] });
        }
      }
      if (remaining >= 25) {
        const practice = takeFrom(practicePool, "practice", true);
        if (practice) {
          push("practice", Math.min(remaining, 30), {
            chapter: practice.chapter,
            title: `Board questions: ${shortTitle(practice.chapter)}`,
            goal: practice.chapter.traps?.[0] ? `Trap to avoid: ${practice.chapter.traps?.[0]}` : undefined,
          });
        }
      }
      if (remaining >= 10 && dueCards > 0) {
        push("flashcards", 10, { subject: "ALL", title: `Recall: ${Math.min(dueCards, 24)} due cards` });
      }
      days.push({
        date,
        index,
        week: Math.floor(index / 7) + 1,
        phase,
        budget,
        planned: budget - remaining,
        carried,
        milestone: left === 21 ? "Peak phase: syllabus closed, marks phase begins" : undefined,
        note: carried ? `+${carried} min rescued from missed days` : undefined,
        tasks,
      });
      continue;
    }

    /* ------------------- foundation / consolidation ------------------- */
    const learnShare = phase === "foundation" ? 0.55 : 0.3;
    const learnBudget = Math.min(remaining, Math.round(budget * learnShare), 75);
    const learn = learnPool.length ? takeFrom(learnPool, "learn", true) : null;
    if (learn && learnBudget >= 20) {
      push("learn", learnBudget, { chapter: learn.chapter, goal: learn.chapter.keyPoints[0] });
      learnedRecent.push(learn.chapter.id);
      sameDayLearned.push(learn.chapter.id);
      if (learnedRecent.length > 6) learnedRecent.shift();
    }

    const practice = practicePool.length ? takeFrom(practicePool, "practice", true) : null;
    if (practice && remaining >= 20) {
      push("practice", Math.min(remaining, Math.round(budget * 0.3)), {
        chapter: practice.chapter,
        title: `Board questions: ${shortTitle(practice.chapter)}`,
        goal: practice.chapter.traps?.[0] ? `Trap to avoid: ${practice.chapter.traps?.[0]}` : "Answer in CBSE format: definition → 2 value points → example.",
      });
    }

    if (remaining >= 20 && learnedRecent.length > 0) {
      const revise = pickReviseTarget();
      if (revise) {
        const sameDay = sameDayLearned.includes(revise.chapter.id);
        push("revise", Math.min(remaining, Math.round(budget * 0.2), 30), {
          chapter: revise.chapter,
          title: sameDay ? `Consolidate: ${shortTitle(revise.chapter)}` : `Revise: ${shortTitle(revise.chapter)}`,
          goal: sameDay
            ? "Close the loop while it is fresh — working notes, then one question from memory."
            : revise.chapter.formulas?.[0]
              ? `Recall: ${revise.chapter.formulas?.[0]?.label}`
              : revise.chapter.keyPoints[1],
        });
      }
    }

    if (remaining >= 10 && (dueCards > 0 || index % 2 === 0)) {
      push("flashcards", 10, { subject: "ALL", title: dueCards > 0 ? `Recall: ${Math.min(dueCards, 24)} due cards` : "Recall: keep the streak alive" });
    }

    const checkpoint = index > 0 && index % 7 === 6;
    if (checkpoint && remaining >= 25) {
      push("mock", Math.min(remaining, 45), {
        subject: "MIX",
        title: "Weekly checkpoint: 45-minute mixed paper",
        goal: "One sitting, no pauses. This is the score that tells you whether the week worked.",
      });
    }

    days.push({
      date,
      index,
      week: Math.floor(index / 7) + 1,
      phase,
      budget,
      planned: budget - remaining,
      carried,
      milestone: checkpoint ? "Weekly checkpoint" : undefined,
      note: carried ? `+${carried} min rescued from missed days` : undefined,
      tasks,
    });
  }

  return days;
}

/* ------------------------------------------------------------------------- */
/* Derived views                                                              */
/* ------------------------------------------------------------------------- */

export function roadmapStats(days: RoadmapDay[], tasksDone: Set<string>) {
  const all = days.flatMap((d) => d.tasks);
  const totalMinutes = all.reduce((s, t) => s + t.planned_minutes, 0);
  const doneMinutes = all.filter((t) => tasksDone.has(t.key)).reduce((s, t) => s + t.planned_minutes, 0);
  const learnChapters = new Set(all.filter((t) => t.task_type === "learn").map((t) => t.chapter_key)).size;
  return {
    tasks: all.length,
    minutes: totalMinutes,
    doneMinutes,
    learnChapters,
    completedTasks: all.filter((t) => tasksDone.has(t.key)).length,
    xpAvailable: all.reduce((s, t) => s + t.xp, 0),
  };
}

/** Minutes still owed from days that are already in the past. */
export function missedMinutes(
  tasks: { scheduled_date: string; status: string; planned_minutes: number }[],
  today = todayKey()
) {
  return tasks
    .filter((t) => t.status !== "completed" && t.scheduled_date < today)
    .reduce((s, t) => s + t.planned_minutes, 0);
}

export function missedDayCount(
  tasks: { scheduled_date: string; status: string }[],
  today = todayKey()
) {
  const days = new Set<string>();
  tasks.forEach((t) => {
    if (t.status !== "completed" && t.scheduled_date < today) days.add(t.scheduled_date);
  });
  return days.size;
}

export function phaseProgress(days: RoadmapDay[], tasksDone: Set<string>) {
  const order: Phase[] = ["foundation", "consolidation", "peak", "final"];
  return order
    .map((phase) => {
      const list = days.filter((d) => d.phase === phase);
      const all = list.flatMap((d) => d.tasks);
      return {
        phase,
        days: list.length,
        total: all.length,
        done: all.filter((t) => tasksDone.has(t.key)).length,
      };
    })
    .filter((p) => p.days > 0);
}

export function dayState(
  day: RoadmapDay,
  stored: { status: string; planned_minutes?: number }[],
  today = todayKey()
): "done" | "today" | "partial" | "missed" | "upcoming" | "rest" {
  if (!stored.length && !day.tasks.length) return "rest";
  const total = stored.length || day.tasks.length;
  const done = stored.filter((t) => t.status === "completed").length;
  if (total > 0 && done === total) return "done";
  if (day.date === today) return "today";
  if (day.date < today) return done > 0 ? "partial" : "missed";
  if (done > 0) return "partial";
  return "upcoming";
}
