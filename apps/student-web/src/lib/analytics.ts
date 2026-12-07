import { CHAPTERS } from "@/content/chapters";
import { SUBJECT_BY_CODE, SUBJECTS } from "@/content/subjects";
import type { Chapter, SubjectCode } from "@/content/types";
import { clamp, dayKey, pct } from "./utils";

export interface AttemptLite {
  question_key: string;
  subject_code: string;
  chapter_key: string;
  is_correct: boolean | null;
  marks_awarded: number | null;
  max_marks: number | null;
  created_at: string;
  time_spent_seconds?: number | null;
}

export interface LessonStateLite {
  chapter_key: string;
  completed: boolean;
  bookmarked?: boolean;
}

export interface CardLite {
  card_key: string;
  chapter_key: string | null;
  reps: number;
  lapses: number;
  due_at?: string;
  dueAt?: string;
}

export interface ChapterStat {
  chapter: Chapter;
  attempts: number;
  correct: number;
  accuracy: number;
  completed: boolean;
  mastery: number;
  marksEarned: number;
  marksPossible: number;
  lastAttempt: string | null;
  dueCards: number;
}

export function chapterStats(
  attempts: AttemptLite[],
  lessons: LessonStateLite[],
  cards: CardLite[]
): Record<string, ChapterStat> {
  const byChapter = new Map<string, AttemptLite[]>();
  for (const a of attempts) {
    const list = byChapter.get(a.chapter_key) ?? [];
    list.push(a);
    byChapter.set(a.chapter_key, list);
  }
  const lessonMap = new Map(lessons.map((l) => [l.chapter_key, l]));
  const dueByChapter = new Map<string, number>();
  for (const c of cards) {
    if (!c.chapter_key) continue;
    const dueIso = c.due_at ?? c.dueAt ?? null;
    if (dueIso && new Date(dueIso).getTime() <= Date.now()) {
      dueByChapter.set(c.chapter_key, (dueByChapter.get(c.chapter_key) ?? 0) + 1);
    }
  }

  const out: Record<string, ChapterStat> = {};
  for (const chapter of CHAPTERS) {
    const list = byChapter.get(chapter.id) ?? [];
    const correct = list.filter((a) => a.is_correct === true).length;
    const marksEarned = list.reduce((s, a) => s + Number(a.marks_awarded ?? 0), 0);
    const marksPossible = list.reduce((s, a) => s + Number(a.max_marks ?? 0), 0);
    const accuracy = list.length ? Math.round((correct / list.length) * 100) : 0;
    const completed = Boolean(lessonMap.get(chapter.id)?.completed);
    const retention = cards
      .filter((c) => c.chapter_key === chapter.id)
      .reduce((s, c) => s + (c.reps > 0 ? 100 : 0), 0);
    const cardCount = cards.filter((c) => c.chapter_key === chapter.id).length;
    const retentionScore = cardCount ? Math.round(retention / cardCount) : 0;
    const mastery = clamp(
      Math.round(accuracy * 0.5 + (completed ? 100 : 0) * 0.3 + (cardCount ? retentionScore : accuracy) * 0.2)
    );
    const lastAttempt = list.length
      ? list.map((a) => a.created_at).sort((a, b) => (a < b ? 1 : -1))[0]
      : null;
    out[chapter.id] = {
      chapter,
      attempts: list.length,
      correct,
      accuracy,
      completed,
      mastery,
      marksEarned,
      marksPossible,
      lastAttempt,
      dueCards: dueByChapter.get(chapter.id) ?? 0,
    };
  }
  return out;
}

export function subjectScore(stats: Record<string, ChapterStat>, code: string) {
  const chapters = CHAPTERS.filter((c) => c.subject === code);
  const totalMarks = chapters.reduce((s, c) => s + c.marks, 0) || 1;
  const weighted = chapters.reduce((s, c) => s + (stats[c.id]?.mastery ?? 0) * c.marks, 0);
  const avg = Math.round(weighted / totalMarks);
  const completed = chapters.filter((c) => stats[c.id]?.completed).length;
  return { score: avg, completed, total: chapters.length, masteryPct: avg };
}

export function readiness(stats: Record<string, ChapterStat>, subjectCodes: string[]) {
  const codes = subjectCodes.length ? subjectCodes : SUBJECTS.map((s) => s.code);
  const per = codes.map((code) => ({ code, ...subjectScore(stats, code) }));
  const avg = per.length ? Math.round(per.reduce((s, p) => s + p.score, 0) / per.length) : 0;
  const attempted = Object.values(stats).filter((s) => s.attempts > 0).length;
  const completed = Object.values(stats).filter((s) => s.completed).length;
  return { overall: avg, per, attemptedChapters: attempted, completedChapters: completed };
}

export function predictedBand(readinessScore: number, subject: string) {
  const s = SUBJECT_BY_CODE[subject] ?? SUBJECTS[0];
  const theory = s.marks.theory;
  // Conservative mapping: readiness 70 ≈ 75% board score, readiness 90 ≈ 92%.
  const factor = 0.66 + readinessScore / 250;
  const estimate = Math.min(theory * 0.98, Math.round(theory * factor));
  return {
    estimate,
    max: theory,
    band: `${Math.max(0, estimate - 4)}–${Math.min(theory, estimate + 4)}`,
  };
}

export function streakDays(sessions: { created_at: string }[], attempts: AttemptLite[]) {
  const days = new Set<string>();
  sessions.forEach((s) => days.add(dayKey(s.created_at)));
  attempts.forEach((a) => days.add(dayKey(a.created_at)));
  let streak = 0;
  const cursor = new Date();
  // allow today to be empty (streak still alive from yesterday)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function lastNDays(n: number) {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

export function weeklyMinutes(sessions: { created_at: string; duration_minutes: number }[], days = 14) {
  const keys = lastNDays(days);
  const map = new Map(keys.map((k) => [k, 0]));
  for (const s of sessions) {
    const k = dayKey(s.created_at);
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + Number(s.duration_minutes || 0));
  }
  return keys.map((k) => ({ date: k, minutes: map.get(k) ?? 0 }));
}

export function timeBySubject(sessions: { subject_code?: string | null; duration_minutes: number }[]) {
  const map = new Map<string, number>();
  for (const s of sessions) {
    const code = s.subject_code || "OTHER";
    map.set(code, (map.get(code) ?? 0) + Number(s.duration_minutes || 0));
  }
  return [...map.entries()]
    .map(([code, minutes]) => ({ code, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
}

export function accuracyTrend(attempts: AttemptLite[], days = 14) {
  const keys = lastNDays(days);
  return keys.map((k) => {
    const dayAttempts = attempts.filter((a) => dayKey(a.created_at) === k);
    const correct = dayAttempts.filter((a) => a.is_correct).length;
    return {
      date: k,
      total: dayAttempts.length,
      accuracy: dayAttempts.length ? Math.round((correct / dayAttempts.length) * 100) : 0,
    };
  });
}

export const weakChapters = (stats: Record<string, ChapterStat>, limit = 4) =>
  Object.values(stats)
    .filter((s) => s.attempts > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.chapter.marks - a.chapter.marks)
    .slice(0, limit);

export const nextBestChapter = (stats: Record<string, ChapterStat>, subjectCodes: string[]) => {
  const candidates = CHAPTERS.filter((c) => subjectCodes.length === 0 || subjectCodes.includes(c.subject)).filter(
    (c) => !stats[c.id]?.completed
  );
  if (!candidates.length) return null;
  return (
    candidates
      .map((c) => {
        const s = stats[c.id];
        const priority = c.marks * 2 + (s && s.attempts > 0 ? (100 - s.accuracy) / 10 : 8) - (s?.attempts ?? 0);
        return { chapter: c, priority };
      })
      .sort((a, b) => b.priority - a.priority)[0]?.chapter ?? candidates[0]
  );
};

export const overallCoverage = (stats: Record<string, ChapterStat>) => {
  const done = Object.values(stats).filter((s) => s.completed).length;
  return { done, total: CHAPTERS.length, pct: pct(done, CHAPTERS.length) };
};

export function dueCardList<T extends { dueAt?: string | null; reps?: number }>(cards: Record<string, T>) {
  return Object.entries(cards)
    .filter(([, c]) => !c.dueAt || new Date(c.dueAt).getTime() <= Date.now() + 60_000)
    .sort((a, b) => {
      const at = a[1].dueAt ? new Date(a[1].dueAt).getTime() : 0;
      const bt = b[1].dueAt ? new Date(b[1].dueAt).getTime() : 0;
      return at - bt;
    })
    // The key is the card identity everywhere else in the app — never drop it.
    .map(([card_key, c]) => ({ ...c, card_key }));
}
