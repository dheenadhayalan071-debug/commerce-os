/**
 * Lightweight SM-2 style scheduler for the flashcard system.
 * Ratings: 0 = again, 1 = hard, 2 = good, 3 = easy.
 */
export type Rating = 0 | 1 | 2 | 3;

export interface CardSchedule {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string | null;
}

export const NEW_CARD: CardSchedule = {
  ease: 2.5,
  intervalDays: 0,
  reps: 0,
  lapses: 0,
  dueAt: new Date().toISOString(),
  lastReviewedAt: null,
};

export function review(card: Partial<CardSchedule> | undefined, rating: Rating, now = new Date()): CardSchedule {
  const base: CardSchedule = { ...NEW_CARD, ...(card ?? {}) };
  let { ease, intervalDays, reps, lapses } = base;

  if (rating === 0) {
    lapses += 1;
    reps = 0;
    intervalDays = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (rating === 1) ease = Math.max(1.3, ease - 0.15);
    if (rating === 3) ease = Math.min(3.2, ease + 0.15);

    if (reps === 1) intervalDays = rating === 1 ? 1 : rating === 2 ? 2 : 4;
    else if (reps === 2) intervalDays = rating === 1 ? 3 : rating === 2 ? 6 : 8;
    else intervalDays = Math.round(Math.max(1, intervalDays) * ease * (rating === 1 ? 0.8 : 1));
    // Hard ceiling: keeps schedules inside a board year and cannot overflow Date.
    intervalDays = Math.min(365, Math.max(1, intervalDays));
  }

  const due = new Date(now);
  due.setDate(due.getDate() + Math.max(rating === 0 ? 0 : 1, intervalDays));

  return {
    ease: Math.round(ease * 100) / 100,
    intervalDays,
    reps,
    lapses,
    dueAt: due.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export const isDue = (dueAt?: string | null) => !dueAt || new Date(dueAt).getTime() <= Date.now() + 60_000;

export const retentionScore = (reps: number, lapses: number) => {
  if (reps === 0 && lapses === 0) return 0;
  const attempts = reps + lapses;
  return Math.round((reps / Math.max(1, attempts)) * 100);
};
