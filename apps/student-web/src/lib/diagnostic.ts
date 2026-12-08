import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import type { SubjectCode } from "@/content/types";
import type { PlannedTask } from "./plan";
import { addDays, clamp, todayKey } from "./utils";

/**
 * The readiness diagnostic.
 *
 * A paper is a fixed blueprint, not a random quiz: every selected subject contributes one
 * item at each cognitive level, so a high score cannot come from memorisation alone. The
 * engine here is deliberately free of content imports — the item bank lives in
 * `@/content/diagnostic` and is only pulled into the /diagnostic route bundle.
 */

export type DiagnosticSkill = "recall" | "concept" | "application" | "analysis";

export interface DiagnosticItem {
  id: string;
  subject: SubjectCode;
  chapterId: string;
  skill: DiagnosticSkill;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Seconds a well-prepared student should need. Used for the pace verdict. */
  seconds: number;
}

export interface DiagnosticAnswer {
  itemId: string;
  choice: number | null;
  seconds: number;
}

export interface SubjectOutcome {
  code: SubjectCode;
  name: string;
  short: string;
  /** 0–100 weighted accuracy for this subject. */
  score: number;
  correct: number;
  answered: number;
  total: number;
  /** Projected theory marks, with the honest MCQ-overstatement caveat applied. */
  predicted: number;
  band: { low: number; high: number };
  weakestSkill: DiagnosticSkill | null;
}

export interface SkillOutcome {
  skill: DiagnosticSkill;
  label: string;
  score: number;
  correct: number;
  total: number;
  blurb: string;
}

export interface DiagnosticResult {
  version: 1;
  takenAt: string;
  itemCount: number;
  answered: number;
  correct: number;
  score: number;
  level: { index: number; name: string; blurb: string };
  band: { low: number; high: number };
  seconds: number;
  pace: { medianSeconds: number; expectedSeconds: number; verdict: "ahead" | "on-pace" | "slow" };
  subjects: SubjectOutcome[];
  skills: SkillOutcome[];
  strengths: { title: string; detail: string }[];
  gaps: DiagnosticGap[];
  confidence: "high" | "medium" | "low";
  headline: string;
  planSummary: string;
}

export interface DiagnosticGap {
  subject: SubjectCode;
  chapterId: string;
  chapterTitle: string;
  subjectShort: string;
  /** How many diagnostic items this chapter's content got wrong. */
  misses: number;
  marks: number;
  /** marks × misses — the ordering used by the plan. */
  weight: number;
}

export const DIAGNOSTIC_TITLE = "Readiness diagnostic";
export const DIAGNOSTIC_VERSION = 1;

export const SKILL_LABEL: Record<DiagnosticSkill, string> = {
  recall: "Recall",
  concept: "Understanding",
  application: "Application",
  analysis: "Analysis",
};

export const SKILL_BLURB: Record<DiagnosticSkill, string> = {
  recall: "Definitions, formats and facts the paper assumes you know cold.",
  concept: "Distinctions, reasoning and 'why', not just 'what'.",
  application: "Numbers, cases and scenarios — the marks most students drop.",
  analysis: "Compare, evaluate, justify. The 6-mark end of the paper.",
};

export const SKILL_ORDER: DiagnosticSkill[] = ["recall", "concept", "application", "analysis"];

const DIFFICULTY_WEIGHT: Record<DiagnosticItem["difficulty"], number> = { easy: 0.85, medium: 1, hard: 1.2 };

const weightOf = (item: DiagnosticItem) => DIFFICULTY_WEIGHT[item.difficulty];

export const DIAGNOSTIC_LEVELS = [
  { min: 0, name: "Foundation", blurb: "Start with NCERT line by line; everything else will feel uphill until this is solid." },
  { min: 40, name: "Developing", blurb: "The shape is there. Your marks will move fastest through worked examples and formats." },
  { min: 60, name: "Secure", blurb: "You can hold your own on routine questions. The next jump is application and speed." },
  { min: 78, name: "Advanced", blurb: "Strong base. You are losing marks in the last 20%: analysis wording and time." },
  { min: 90, name: "Board-ready", blurb: "Revision, presentation and exam temperament are now worth more than new content." },
] as const;

export function levelFor(score: number) {
  let index = 0;
  DIAGNOSTIC_LEVELS.forEach((l, i) => {
    if (score >= l.min) index = i;
  });
  const l = DIAGNOSTIC_LEVELS[index];
  return { index, name: l.name, blurb: l.blurb };
}

/** Every subject contributes an item per skill level, so the paper cannot be gamed by topic. */
export function blueprintFor(subjectCount: number) {
  const perSubject = subjectCount > 6 ? 4 : 5;
  const skills: DiagnosticSkill[] =
    perSubject === 4 ? ["recall", "concept", "application", "analysis"] : ["recall", "concept", "application", "application", "analysis"];
  return { perSubject, skills, items: perSubject * subjectCount };
}

export function subjectWeight(code: SubjectCode) {
  const s = SUBJECT_BY_CODE[code];
  return s ? s.marks.theory : 80;
}

/**
 * Scores a paper honestly: an unanswered item is a lost mark, not a dropped question.
 * Anything else lets a student skip the hard half and read a flattering number.
 */
export function scoreDiagnostic(items: DiagnosticItem[], answers: DiagnosticAnswer[], takenAt = new Date().toISOString()): DiagnosticResult {
  const byId = new Map(answers.map((a) => [a.itemId, a]));
  const perSubject = new Map<SubjectCode, { w: number; wc: number; correct: number; answered: number; total: number; bySkill: Map<DiagnosticSkill, { w: number; wc: number; total: number; correct: number }> }>();
  const perSkill = new Map<DiagnosticSkill, { w: number; wc: number; total: number; correct: number }>();
  const missByChapter = new Map<string, number>();

  let totalW = 0;
  let totalWc = 0;
  let correct = 0;
  let answered = 0;
  let seconds = 0;
  const perItemSeconds: number[] = [];

  for (const item of items) {
    const a = byId.get(item.id);
    const isAnswered = a != null && a.choice != null;
    const isCorrect = isAnswered && a!.choice === item.correctIndex;
    const w = weightOf(item);
    totalW += w;

    const sub = perSubject.get(item.subject) ?? {
      w: 0,
      wc: 0,
      correct: 0,
      answered: 0,
      total: 0,
      bySkill: new Map<DiagnosticSkill, { w: number; wc: number; total: number; correct: number }>(),
    };
    sub.w += w;
    sub.total += 1;
    if (isAnswered) sub.answered += 1;
    if (isCorrect) {
      sub.correct += 1;
      sub.wc += w;
      totalWc += w;
      correct += 1;
    }
    const sk = sub.bySkill.get(item.skill) ?? { w: 0, wc: 0, total: 0, correct: 0 };
    sk.w += w;
    sk.total += 1;
    if (isCorrect) {
      sk.correct += 1;
      sk.wc += w;
    }
    sub.bySkill.set(item.skill, sk);
    perSubject.set(item.subject, sub);

    const g = perSkill.get(item.skill) ?? { w: 0, wc: 0, total: 0, correct: 0 };
    g.w += w;
    g.total += 1;
    if (isCorrect) {
      g.correct += 1;
      g.wc += w;
    }
    perSkill.set(item.skill, g);

    if (isAnswered) {
      answered += 1;
      seconds += Math.max(0, Math.round(a!.seconds));
      perItemSeconds.push(Math.max(0, a!.seconds));
    }
    if (isAnswered && !isCorrect) missByChapter.set(item.chapterId, (missByChapter.get(item.chapterId) ?? 0) + 1);
  }

  const score = totalW ? Math.round((totalWc / totalW) * 100) : 0;
  const level = levelFor(score);

  const subjects: SubjectOutcome[] = SUBJECTS.filter((s) => perSubject.has(s.code)).map((s) => {
    const agg = perSubject.get(s.code)!;
    const sub = agg.w ? Math.round((agg.wc / agg.w) * 100) : 0;
    const theory = s.marks.theory;
    // MCQ accuracy overstates long-answer performance; pull the projection back a little.
    const predicted = Math.round((sub / 100) * theory * 0.94);
    const spread = Math.max(3, Math.round(theory * 0.08));
    let weakest: DiagnosticSkill | null = null;
    let weakestScore = 101;
    for (const [skill, v] of agg.bySkill) {
      const sc = v.w ? Math.round((v.wc / v.w) * 100) : 0;
      if (sc < weakestScore) {
        weakestScore = sc;
        weakest = skill;
      }
    }
    return {
      code: s.code,
      name: s.name,
      short: s.short,
      score: sub,
      correct: agg.correct,
      answered: agg.answered,
      total: agg.total,
      predicted,
      band: { low: clamp(predicted - spread, 0, theory), high: clamp(predicted + spread, 0, theory) },
      weakestSkill: weakest,
    };
  });

  subjects.sort((a, b) => a.score - b.score);

  const skills: SkillOutcome[] = SKILL_ORDER.filter((k) => perSkill.has(k)).map((skill) => {
    const v = perSkill.get(skill)!;
    return {
      skill,
      label: SKILL_LABEL[skill],
      score: v.w ? Math.round((v.wc / v.w) * 100) : 0,
      correct: v.correct,
      total: v.total,
      blurb: SKILL_BLURB[skill],
    };
  });

  const expectedSeconds = items.reduce((s, i) => s + i.seconds, 0);
  const sorted = [...perItemSeconds].sort((a, b) => a - b);
  const medianSeconds = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const expectedMedian = items.length
    ? Math.round(items.reduce((s, i) => s + i.seconds, 0) / items.length)
    : 0;
  const paceVerdict: DiagnosticResult["pace"]["verdict"] =
    medianSeconds === 0 ? "on-pace" : medianSeconds > expectedMedian * 1.6 ? "slow" : medianSeconds < expectedMedian * 0.65 ? "ahead" : "on-pace";

  const gaps: DiagnosticGap[] = [...missByChapter.entries()]
    .map(([chapterId, misses]) => {
      const chapter = CHAPTERS.find((c) => c.id === chapterId);
      if (!chapter) return null;
      return {
        subject: chapter.subject,
        chapterId,
        chapterTitle: chapter.title,
        subjectShort: SUBJECT_BY_CODE[chapter.subject]?.short ?? chapter.subject,
        misses,
        marks: chapter.marks,
        weight: chapter.marks * misses,
      } satisfies DiagnosticGap;
    })
    .filter((g): g is DiagnosticGap => Boolean(g))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);

  const strongestSubject = [...subjects].sort((a, b) => b.score - a.score)[0] ?? null;
  const strongestSkill = [...skills].sort((a, b) => b.score - a.score)[0] ?? null;
  const weakestSkillOutcome = [...skills].sort((a, b) => a.score - b.score)[0] ?? null;

  const strengths: DiagnosticResult["strengths"] = [];
  if (strongestSubject && strongestSubject.score >= 55) {
    strengths.push({
      title: `${strongestSubject.short} is your anchor`,
      detail: `${strongestSubject.score}% on this paper — protect it with one revision block a week, not daily rescue.`,
    });
  }
  if (strongestSkill) {
    strengths.push({
      title: `${strongestSkill.label} is working`,
      detail: `${strongestSkill.score}% at this level. Keep the same approach; it is producing marks.`,
    });
  }
  if (paceVerdict === "ahead") {
    strengths.push({ title: "You finish early", detail: "Speed is an asset — spend it on checking working notes, not on leaving early." });
  }
  if (!strengths.length) {
    strengths.push({
      title: "You showed up",
      detail: "A diagnostic taken honestly is worth more than a month of guessing. Everything below is built from it.",
    });
  }

  const confidence: DiagnosticResult["confidence"] =
    answered >= items.length * 0.9 ? "high" : answered >= items.length * 0.7 ? "medium" : "low";

  const headline =
    score >= 78
      ? `You're at ${level.name.toLowerCase()} level — ${score}% on this paper. The remaining marks are in precision, not coverage.`
      : score >= 60
      ? `You're ${level.name.toLowerCase()} at ${score}%. The gap to 90 is application and presentation, not new chapters.`
      : score >= 40
      ? `You're ${level.name.toLowerCase()} at ${score}%. Building the base chapter by chapter will move this fastest.`
      : `You're at ${level.name.toLowerCase()} — ${score}%. That is a starting line, not a verdict: the plan below rebuilds from the ground.`;

  const biggestGap = gaps[0] ?? null;
  const planSummary = biggestGap
    ? `Your 14-day plan repairs ${gaps.length} chapter${gaps.length === 1 ? "" : "s"} first — starting with ${SUBJECT_BY_CODE[biggestGap.subject]?.short ?? biggestGap.subject}: ${biggestGap.chapterTitle}.${
        weakestSkillOutcome ? ` ${weakestSkillOutcome.label} is your softest skill, so those blocks pair worked examples with practice.` : ""
      }`
    : "Your 14-day plan moves straight into mixed practice and timed sections.";

  return {
    version: DIAGNOSTIC_VERSION,
    takenAt,
    itemCount: items.length,
    answered,
    correct,
    score,
    level,
    band: { low: clamp(score - 8, 0, 100), high: clamp(score + 6, 0, 100) },
    seconds,
    pace: { medianSeconds, expectedSeconds, verdict: paceVerdict },
    subjects,
    skills,
    strengths,
    gaps,
    confidence,
    headline,
    planSummary,
  };
}

/**
 * Turns a result into a two-week plan: repair the chapters the paper actually caught,
 * keep the strongest subject warm, and end both weeks with a timed section.
 */
export function buildDiagnosticPlan(
  result: DiagnosticResult,
  opts: { dailyMinutes: number; startDate?: string; days?: number }
): PlannedTask[] {
  const dailyMinutes = clamp(Math.round(opts.dailyMinutes || 150), 45, 600);
  const start = opts.startDate ?? todayKey();
  const days = Math.max(7, Math.min(21, opts.days ?? 14));
  const blocksPerDay = dailyMinutes >= 200 ? 3 : dailyMinutes >= 100 ? 2 : 1;

  const repair = result.gaps.length
    ? result.gaps.map((g) => ({ subject: g.subject, chapterId: g.chapterId, title: g.chapterTitle, kind: "repair" as const }))
    : result.subjects.slice(0, 3).map((s) => {
        const chapter = CHAPTERS.filter((c) => c.subject === s.code).sort((a, b) => b.marks - a.marks)[0];
        return { subject: s.code, chapterId: chapter?.id ?? "", title: chapter?.title ?? s.name, kind: "repair" as const };
      });

  const anchor = [...result.subjects].sort((a, b) => b.score - a.score)[0];
  const keepWarm = anchor
    ? CHAPTERS.filter((c) => c.subject === anchor.code)
        .sort((a, b) => b.marks - a.marks)
        .slice(0, 2)
        .map((c) => ({ subject: c.subject, chapterId: c.id, title: c.title, kind: "maintain" as const }))
    : [];

  const tasks: PlannedTask[] = [];
  let repairCursor = 0;
  let warmCursor = 0;

  for (let day = 0; day < days; day += 1) {
    const date = todayKey(addDays(start, day));
    const isMockDay = day === 6 || day === days - 1;
    let remaining = dailyMinutes;

    if (isMockDay) {
      const minutes = Math.min(remaining, 60);
      tasks.push({
        subject_code: "ALL",
        chapter_key: "",
        task_type: "mock",
        title: day === days - 1 ? "Full-length mock: timed, no notes" : "Sectional mock: 60 min, exam conditions",
        scheduled_date: date,
        planned_minutes: minutes,
      });
      remaining -= minutes;
    }

    for (let b = 0; b < blocksPerDay && remaining >= 25; b += 1) {
      const minutes = Math.max(20, Math.min(remaining - 10, b === 0 ? 55 : 40));
      const useWarm = keepWarm.length > 0 && b > 0 && day % 3 === 2;
      const pick = useWarm ? keepWarm[warmCursor++ % keepWarm.length] : repair[repairCursor++ % repair.length];
      if (!pick) break;

      const first = day < 3;
      const type: PlannedTask["task_type"] = pick.kind === "maintain" ? "revise" : first ? "learn" : "practice";
      const verb = type === "learn" ? "Learn" : type === "practice" ? "Practice" : "Revise";
      tasks.push({
        subject_code: pick.subject,
        chapter_key: pick.chapterId,
        task_type: type,
        title: `${verb}: ${pick.title}`,
        scheduled_date: date,
        planned_minutes: minutes,
      });
      remaining -= minutes;
    }

    if (remaining >= 8) {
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

/** Compact label used on the dashboard and planner chips. */
export function bandLabel(score: number) {
  return `${levelFor(score).name} · ${score}%`;
}

/** Diagnostic runs are stored as submitted exams; they must not pollute mock statistics. */
export const isDiagnosticExam = (e: { title?: string | null }) => (e.title ?? "").startsWith(DIAGNOSTIC_TITLE);

export function mocksOnly<T extends { title?: string | null }>(exams: T[]): T[] {
  return exams.filter((e) => !isDiagnosticExam(e));
}

export function latestDiagnostic<T extends { title?: string | null; results?: any }>(exams: T[]): DiagnosticResult | null {
  const found = exams.find((e) => isDiagnosticExam(e));
  const raw = found?.results?.result;
  if (raw && raw.version === DIAGNOSTIC_VERSION) return raw as DiagnosticResult;
  return null;
}
