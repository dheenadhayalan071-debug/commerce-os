/**
 * Daily goals, streaks, records and the weekly comparison.
 *
 * The rule for everything in this file: a number is shown only if the student's own
 * history produced it. Quests reset at midnight, the streak strip reads real active days,
 * records are the best day they actually had — nothing here ticks on a timer or rewards
 * opening the app.
 */

/* --------------------------------- quests --------------------------------- */

export type QuestUnit = "min" | "questions" | "cards" | "chapters" | "papers" | "accuracy";

export interface Quest {
  id: string;
  label: string;
  detail: string;
  have: number;
  need: number;
  unit: QuestUnit;
  xp: number;
  done: boolean;
}

export interface QuestInputs {
  /** Minutes studied today. */
  minutes: number;
  /** Questions answered today. */
  questions: number;
  /** Of those, how many were right. */
  correct: number;
  /** Flashcards rated today. */
  cards: number;
  /** Chapters completed today. */
  chapters: number;
  /** Timed papers sat today. */
  papers: number;
  /** yyyy-mm-dd — the day the quests belong to. */
  date: string;
}

/** Small deterministic hash so a day's quests are stable within the day and vary across days. */
export function daySeed(date: string): number {
  let hash = 7;
  for (let i = 0; i < date.length; i += 1) hash = (hash * 31 + date.charCodeAt(i)) % 100003;
  return hash;
}

const ACCURACY_FLOOR = 10;

function pick<T>(list: readonly T[], index: number): T {
  return list[index % list.length];
}

/**
 * Three quests a day: one about time, one about volume, one about quality. That is the
 * mix that keeps a student honest — minutes alone can be aimless, accuracy alone can be
 * dodged by answering two questions.
 */
export function dailyQuests(input: QuestInputs): Quest[] {
  const seed = daySeed(input.date);
  const accuracy = input.questions > 0 ? Math.round((input.correct / input.questions) * 100) : 0;

  const minuteNeed = pick([30, 45, 60] as const, seed);
  const timeQuest: Quest = {
    id: "minutes",
    label: `Study for ${minuteNeed} minutes`,
    detail: "Logged focus sessions count. The timer in the header is the easiest way to bank it.",
    have: Math.min(input.minutes, minuteNeed),
    need: minuteNeed,
    unit: "min",
    xp: 25,
    done: input.minutes >= minuteNeed,
  };

  const volumeKind = pick(["questions", "cards", "chapters"] as const, Math.floor(seed / 3));
  const volumeQuest: Quest =
    volumeKind === "questions"
      ? {
          id: "questions",
          label: `Answer ${pick([15, 20, 25] as const, Math.floor(seed / 5))} questions`,
          detail: "Any subject, any difficulty. Accuracy is the next quest's job.",
          have: Math.min(input.questions, pick([15, 20, 25] as const, Math.floor(seed / 5))),
          need: pick([15, 20, 25] as const, Math.floor(seed / 5)),
          unit: "questions",
          xp: 30,
          done: input.questions >= pick([15, 20, 25] as const, Math.floor(seed / 5)),
        }
      : volumeKind === "cards"
        ? {
            id: "cards",
            label: `Review ${pick([10, 15, 20] as const, Math.floor(seed / 5))} flashcards`,
            detail: "Due cards first. Ten honest recalls beat an hour of re-reading.",
            have: Math.min(input.cards, pick([10, 15, 20] as const, Math.floor(seed / 5))),
            need: pick([10, 15, 20] as const, Math.floor(seed / 5)),
            unit: "cards",
            xp: 25,
            done: input.cards >= pick([10, 15, 20] as const, Math.floor(seed / 5)),
          }
        : {
            id: "chapters",
            label: `Finish ${pick([1, 1, 2] as const, Math.floor(seed / 5))} chapter${pick([1, 1, 2] as const, Math.floor(seed / 5)) > 1 ? "s" : ""}`,
            detail: "A chapter is done when its lesson is finished and you have answered in it.",
            have: Math.min(input.chapters, pick([1, 1, 2] as const, Math.floor(seed / 5))),
            need: pick([1, 1, 2] as const, Math.floor(seed / 5)),
            unit: "chapters",
            xp: 40,
            done: input.chapters >= pick([1, 1, 2] as const, Math.floor(seed / 5)),
          };

  const qualityNeed = pick([70, 75, 80] as const, Math.floor(seed / 7));
  const qualityQuest: Quest =
    input.papers > 0 || (seed >> 2) % 4 === 0
      ? {
          id: "paper",
          label: "Sit one timed paper",
          detail: "Twenty questions, one clock. It is the only honest rehearsal for the board hall.",
          have: Math.min(input.papers, 1),
          need: 1,
          unit: "papers",
          xp: 40,
          done: input.papers >= 1,
        }
      : {
          id: "accuracy",
          label: `Score ${qualityNeed}% across ${ACCURACY_FLOOR}+ questions`,
          detail:
            input.questions >= ACCURACY_FLOOR
              ? `You are at ${accuracy}% on ${input.questions} questions today.`
              : `${input.questions} of ${ACCURACY_FLOOR} questions answered so far.`,
          have: Math.min(input.questions, ACCURACY_FLOOR),
          need: ACCURACY_FLOOR,
          unit: "accuracy",
          xp: 35,
          done: input.questions >= ACCURACY_FLOOR && accuracy >= qualityNeed,
        };

  return [timeQuest, volumeQuest, qualityQuest];
}

export const CHEST_XP = 50;

export interface QuestChest {
  done: number;
  total: number;
  xp: number;
  unlocked: boolean;
}

export function questChest(quests: Quest[]): QuestChest {
  const done = quests.filter((q) => q.done).length;
  const unlocked = quests.length > 0 && done === quests.length;
  return { done, total: quests.length, xp: unlocked ? CHEST_XP : 0, unlocked };
}

/** XP actually banked by today's completed quests, plus the chest when it opens. */
export function questsEarned(quests: Quest[]): number {
  return quests.filter((q) => q.done).reduce((sum, q) => sum + q.xp, 0) + questChest(quests).xp;
}

/* --------------------------------- streak --------------------------------- */

export type DayState = "done" | "today" | "missed";

export interface StreakDay {
  date: string;
  label: string;
  state: DayState;
}

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];

/** Last `days` days ending today, oldest first, marked from the set of active dates. */
export function streakStrip(activeDates: string[], today: string, days = 7): StreakDay[] {
  const active = new Set(activeDates);
  const anchor = new Date(`${today}T00:00:00Z`).getTime();
  const out: StreakDay[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(anchor - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    out.push({
      date: key,
      label: WEEKDAY[d.getUTCDay()],
      state: active.has(key) ? "done" : key === today ? "today" : "missed",
    });
  }
  return out;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

export function nextStreakMilestone(streak: number): { target: number; remaining: number } | null {
  const target = STREAK_MILESTONES.find((m) => m > streak);
  return target ? { target, remaining: target - streak } : null;
}

/* --------------------------------- records -------------------------------- */

export interface RecordRow {
  id: string;
  label: string;
  value: string;
  hint: string;
}

export interface RecordInputs {
  sessions: { duration_minutes: number; created_at: string }[];
  attempts: { is_correct: boolean | null; created_at: string }[];
  exams: { percentage: number | null }[];
}

/** Personal bests, computed from real history. Empty values are omitted, not zero-filled. */
export function personalRecords(input: RecordInputs): RecordRow[] {
  const rows: RecordRow[] = [];

  const byDay = new Map<string, number>();
  for (const s of input.sessions) {
    const day = s.created_at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + Number(s.duration_minutes || 0));
  }
  const bestDay = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
  if (bestDay && bestDay[1] > 0) {
    rows.push({
      id: "day",
      label: "Best day",
      value: `${Math.round(bestDay[1])} min`,
      hint: new Date(`${bestDay[0]}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
  }

  let run = 0;
  let bestRun = 0;
  for (const a of [...input.attempts].sort((x, y) => (x.created_at < y.created_at ? -1 : 1))) {
    run = a.is_correct ? run + 1 : 0;
    bestRun = Math.max(bestRun, run);
  }
  if (input.attempts.length > 0) {
    rows.push({
      id: "run",
      label: "Longest correct run",
      value: `${bestRun}`,
      hint: bestRun >= 5 ? "under pressure" : "build it to five",
    });
  }

  const bestPaper = input.exams.reduce((best, e) => Math.max(best, Number(e.percentage ?? 0)), 0);
  if (bestPaper > 0) {
    rows.push({ id: "paper", label: "Best paper", value: `${Math.round(bestPaper)}%`, hint: "mock test" });
  }

  if (input.attempts.length > 0) {
    rows.push({
      id: "answered",
      label: "Questions answered",
      value: `${input.attempts.length}`,
      hint: "since you started",
    });
  }

  return rows;
}

/* --------------------------------- league --------------------------------- */

export interface WeekCompare {
  thisWeek: number;
  lastWeek: number;
  deltaPct: number | null;
  verdict: string;
}

/** This week versus last week, on the last 14 days the store already computes. */
export function weekCompare(weekly: { date: string; minutes: number }[]): WeekCompare {
  const sorted = [...weekly].sort((a, b) => (a.date < b.date ? -1 : 1));
  const lastWeek = sorted.slice(-14, -7).reduce((s, d) => s + Number(d.minutes || 0), 0);
  const thisWeek = sorted.slice(-7).reduce((s, d) => s + Number(d.minutes || 0), 0);
  const deltaPct = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
  const verdict =
    deltaPct === null
      ? "First week — this becomes your baseline."
      : deltaPct >= 15
        ? `Up ${deltaPct}% on last week. Hold it for another seven days.`
        : deltaPct <= -15
          ? `Down ${Math.abs(deltaPct)}% on last week. One good session resets it.`
          : "Level with last week. Consistency is the win.";
  return { thisWeek, lastWeek, deltaPct, verdict };
}
