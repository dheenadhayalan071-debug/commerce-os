import { clamp } from "./utils";

/**
 * Motivation layer.
 *
 * Everything here is derived from work the student actually did — no timers that tick on
 * their own and no rewards for opening the app. XP is earned, levels are honest about how
 * far there is to go, and every locked badge shows the distance left, because a visible
 * next step is what keeps a 17-year-old coming back on a Tuesday night.
 */

export const LEVELS = [
  { name: "Starting line", min: 0, blurb: "Day one. The only thing that matters now is showing up twice." },
  { name: "Steady hand", min: 500, blurb: "The habit is forming. Keep the streak alive and the marks follow." },
  { name: "Scholar", min: 1300, blurb: "You know more than you did last week, and your notes prove it." },
  { name: "Strategist", min: 2600, blurb: "You now choose what to study, not just do what's next." },
  { name: "Board-ready", min: 4600, blurb: "Coverage is behind you. Precision and timing are the work now." },
  { name: "Topper", min: 7200, blurb: "Consistent, complete and quick. Protect this with sleep and revision." },
] as const;

export interface LevelState {
  index: number;
  name: string;
  blurb: string;
  xp: number;
  /** XP needed to reach the next level (0 when maxed). */
  toNext: number;
  /** 0–100 progress within the current level. */
  progress: number;
  nextName: string | null;
}

export const DIFFICULTY_XP = { easy: 12, medium: 16, hard: 22 } as const;

export function xpForAttempt(correct: boolean, difficulty: "easy" | "medium" | "hard") {
  return correct ? DIFFICULTY_XP[difficulty] ?? 16 : 3;
}

export const XP_LESSON = 45;
export const XP_CARD = 6;
export const XP_PER_MINUTE = 1;
export const XP_EXAM = 120;

export interface XpInputs {
  attempts: { is_correct: boolean | null; max_marks?: number | null }[];
  sessions: { duration_minutes: number }[];
  completedLessons: number;
  reviewedCards: number;
  exams: number;
}

export function computeXp(input: XpInputs) {
  const attemptsXp = input.attempts.reduce((sum, a) => {
    // max_marks is the closest proxy we store for item weight.
    const marks = Number(a.max_marks ?? 1);
    const tier = marks >= 6 ? "hard" : marks >= 3 ? "medium" : "easy";
    return sum + xpForAttempt(Boolean(a.is_correct), tier);
  }, 0);
  const minutes = input.sessions.reduce((s, x) => s + Number(x.duration_minutes || 0), 0);
  return Math.round(
    attemptsXp +
      minutes * XP_PER_MINUTE +
      input.completedLessons * XP_LESSON +
      input.reviewedCards * XP_CARD +
      input.exams * XP_EXAM
  );
}

export function levelState(xp: number): LevelState {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.min) index = i;
  });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const span = next ? next.min - current.min : 1;
  return {
    index,
    name: current.name,
    blurb: current.blurb,
    xp,
    toNext: next ? Math.max(0, next.min - xp) : 0,
    progress: next ? clamp(Math.round(((xp - current.min) / span) * 100), 0, 100) : 100,
    nextName: next?.name ?? null,
  };
}

export interface BadgeDefinition {
  id: string;
  label: string;
  description: string;
  icon: "spark" | "flame" | "target" | "book" | "trophy" | "compass" | "shield" | "clock";
  /** 0–100 progress toward unlocking. */
  progress: number;
  earned: boolean;
  /** Human-readable "3 of 7" style line shown under a locked badge. */
  remaining: string;
}

export interface BadgeInputs {
  attempts: number;
  correct: number;
  streak: number;
  coveragePct: number;
  diagnosticTaken: boolean;
  exams: number;
  activeDays: number;
  minutes: number;
}

export function computeBadges(input: BadgeInputs): BadgeDefinition[] {
  const accuracy = input.attempts ? Math.round((input.correct / input.attempts) * 100) : 0;
  const make = (
    id: string,
    label: string,
    description: string,
    icon: BadgeDefinition["icon"],
    have: number,
    need: number,
    remaining: (have: number, need: number) => string
  ): BadgeDefinition => ({
    id,
    label,
    description,
    icon,
    earned: have >= need,
    progress: clamp(Math.round((have / need) * 100), 0, 100),
    remaining: remaining(have, need),
  });

  const badges: BadgeDefinition[] = [
    make("first-step", "First mark", "Answer your first question", "spark", input.attempts, 1, () => "One question to go"),
    make("diagnosed", "Knows the level", "Complete the readiness diagnostic", "compass", input.diagnosticTaken ? 1 : 0, 1, () => "20 minutes, once"),
    make("streak-3", "Three in a row", "Study three days running", "flame", input.streak, 3, (h) => `${Math.max(0, 3 - h)} more days`),
    make("streak-7", "Full week", "Study seven days running", "flame", input.streak, 7, (h) => `${Math.max(0, 7 - h)} more days`),
    make("century", "Century", "Answer 100 questions", "target", input.attempts, 100, (h) => `${Math.max(0, 100 - h)} questions left`),
    make("sharp", "Sharp shooter", "80% accuracy over 50+ questions", "target", Math.min(input.attempts, 50) >= 50 ? accuracy : 0, 80, () => `Now at ${accuracy}%`),
    make("coverage-25", "Quarter covered", "Complete 25% of chapters", "book", input.coveragePct, 25, (h) => `${Math.max(0, 25 - h)}% to go`),
    make("coverage-50", "Half the syllabus", "Complete 50% of chapters", "book", input.coveragePct, 50, (h) => `${Math.max(0, 50 - h)}% to go`),
    make("mock-1", "Exam legs", "Submit a full mock test", "shield", input.exams, 1, () => "One timed paper"),
    make("consistency", "Two-week rhythm", "Study on 10 of the last 14 days", "clock", input.activeDays, 10, (h) => `${Math.max(0, 10 - h)} more days`),
    make("deep-work", "Deep work", "Log 20 hours of study", "trophy", Math.round(input.minutes / 60), 20, (h) => `${Math.max(0, 20 - h)} hours left`),
  ];

  return badges.sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress);
}

export function nextBadge(badges: BadgeDefinition[]) {
  return badges.find((b) => !b.earned && b.progress > 0) ?? badges.find((b) => !b.earned) ?? null;
}

/** Greeting tuned to the hour — small signal that the app knows where the student is in the day. */
export function coachingLine(opts: { hour: number; streak: number; minutesToday: number; target: number; hasPlan: boolean }) {
  if (!opts.hasPlan) return "No plan yet — the readiness check takes 20 minutes and writes your next two weeks.";
  if (opts.minutesToday === 0 && opts.hour < 12) return "First block before lunch. That is the whole trick.";
  if (opts.minutesToday === 0 && opts.hour < 18) return "Nothing logged yet. Twenty focused minutes still counts.";
  if (opts.minutesToday === 0) return "Evening sprint: one block, then close the laptop.";
  if (opts.minutesToday < opts.target * 0.5) return `${Math.round((opts.minutesToday / opts.target) * 100)}% of today's goal. One more block closes it.`;
  if (opts.minutesToday < opts.target) return "Nearly at today's target — finish the block you started.";
  return opts.streak >= 7 ? `${opts.streak}-day streak and today's goal done. Log off properly.` : "Today's goal is done. Stop while it still feels good.";
}
