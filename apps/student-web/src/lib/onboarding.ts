import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS } from "@/content/subjects";
import { clamp, daysBetween } from "./utils";

/**
 * Onboarding maths.
 *
 * The set-up journey asks three questions and then shows the consequences honestly: how many
 * days are actually left, how many hours a day the student just promised, and whether that is
 * enough for the chapter count. Pure functions so the numbers can be tested.
 */

export const CORE_CODES = SUBJECTS.filter((s) => s.core).map((s) => s.code);
export const OPTIONAL_CODES = SUBJECTS.filter((s) => !s.core).map((s) => s.code);

/** Questions the diagnostic will ask for a given selection and mode. */
export function diagnosticSize(subjectCount: number, mode: "quick" | "full" = "full") {
  const count = Math.max(1, subjectCount);
  if (mode === "quick") return count * 3;
  return count > 6 ? count * 4 : count * 5;
}

/** Hours a first pass costs per chapter — read, notes, one practice set. */
export const hoursPerChapter = 1.6;

export interface Runway {
  daysLeft: number;
  weeksLeft: number;
  totalHours: number;
  chapters: number;
  chaptersPerDay: number;
  /** Each chapter needs roughly learn + practise + revise. */
  passesPossible: number;
  verdict: "comfortable" | "workable" | "tight" | "impossible";
  message: string;
}

export function runway(opts: { examDate: string; dailyMinutes: number; subjectCodes?: string[]; today?: Date }): Runway {
  const today = opts.today ?? new Date();
  const daysLeft = Math.max(0, daysBetween(today, opts.examDate));
  const minutes = clamp(opts.dailyMinutes || 0, 0, 720);
  const totalHours = Math.round((daysLeft * minutes) / 60);
  const codes = (opts.subjectCodes ?? []).filter((c) => SUBJECTS.some((s) => s.code === c));
  const scope = codes.length ? CHAPTERS.filter((c) => codes.includes(c.subject)) : CHAPTERS;
  const chapters = scope.length || 1;
  // One honest first pass over a chapter — read, take notes, one practice set — is ~1.6 hours;
  // a revision pass is ~0.7 hours. We express the budget in whole first passes.
  const hoursPerPass = hoursPerChapter * chapters;
  const passesPossible = Math.round((totalHours / hoursPerPass) * 10) / 10;
  const chaptersPerDay = Math.round((chapters / Math.max(1, daysLeft)) * 10) / 10;

  let verdict: Runway["verdict"] = "comfortable";
  if (passesPossible < 2.5) verdict = "workable";
  if (passesPossible < 1.5) verdict = "tight";
  if (passesPossible < 0.9) verdict = "impossible";

  const message =
    daysLeft === 0
      ? "The exam date has passed — pick the next session in Settings."
      : verdict === "impossible"
      ? `${totalHours} hours left for ${chapters} chapters. Either raise the daily minutes or cut a subject — a plan that cannot fit is a plan that fails in week three.`
      : verdict === "tight"
      ? `${totalHours} hours for ${chapters} chapters: one pass, no slack. Raise the daily budget or drop an optional subject.`
      : verdict === "workable"
      ? `${totalHours} hours gives you about ${passesPossible} passes over ${chapters} chapters. Workable if you keep the streak.`
      : `${totalHours} hours gives about ${passesPossible} passes over ${chapters} chapters. Comfortable — protect it with sleep, not longer nights.`;

  return { daysLeft, weeksLeft: Math.floor(daysLeft / 7), totalHours, chapters, chaptersPerDay, passesPossible, verdict, message };
}

export function selectionSummary(codes: string[], mode: "quick" | "full" = "full") {
  const valid = codes.filter((c) => SUBJECTS.some((s) => s.code === c));
  const questions = diagnosticSize(valid.length, mode);
  return {
    codes: valid,
    count: valid.length,
    questions,
    minutes: Math.max(8, Math.round(questions * 0.75)),
    chapters: CHAPTERS.filter((c) => valid.includes(c.subject)).length,
  };
}

export function subjectGroups() {
  return {
    core: SUBJECTS.filter((s) => s.core),
    optional: SUBJECTS.filter((s) => !s.core),
  };
}
