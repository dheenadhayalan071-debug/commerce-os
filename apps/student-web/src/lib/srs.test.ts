import { describe, expect, it } from "vitest";
import { NEW_CARD, isDue, retentionScore, review } from "./srs";

const now = new Date("2026-12-07T09:00:00.000Z");
const days = (iso: string) => Math.round((new Date(iso).getTime() - now.getTime()) / 86_400_000);

describe("SM-2 scheduler", () => {
  it("schedules a first 'good' review two days out", () => {
    const next = review(NEW_CARD, 2, now);
    expect(next.reps).toBe(1);
    expect(next.intervalDays).toBe(2);
    expect(days(next.dueAt)).toBe(2);
  });

  it("moves easy cards further than hard cards", () => {
    const hard = review(NEW_CARD, 1, now);
    const easy = review(NEW_CARD, 3, now);
    expect(hard.intervalDays).toBe(1);
    expect(easy.intervalDays).toBe(4);
    expect(easy.ease).toBeGreaterThan(hard.ease);
  });

  it("resets the streak on 'again' and records a lapse", () => {
    const mature = review(review(NEW_CARD, 2, now), 2, now);
    const lapsed = review(mature, 0, now);
    expect(lapsed.reps).toBe(0);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.ease).toBeLessThan(mature.ease);
    expect(days(lapsed.dueAt)).toBe(0);
  });

  it("grows intervals on repeated successful reviews", () => {
    let card = review(NEW_CARD, 2, now);
    const first = card.intervalDays;
    card = review(card, 2, now);
    card = review(card, 2, now);
    expect(card.intervalDays).toBeGreaterThan(first);
    expect(card.reps).toBe(3);
  });

  it("never lets ease fall below the floor or above the ceiling", () => {
    let card = review(NEW_CARD, 0, now);
    for (let i = 0; i < 30; i++) card = review(card, 0, now);
    expect(card.ease).toBeGreaterThanOrEqual(1.3);

    let easy = review(NEW_CARD, 3, now);
    for (let i = 0; i < 40; i++) easy = review(easy, 3, now);
    expect(easy.ease).toBeLessThanOrEqual(3.2);
  });

  it("tolerates missing card state", () => {
    const next = review(undefined, 2, now);
    expect(next.reps).toBe(1);
    expect(next.intervalDays).toBe(2);
  });
});

describe("retention + due helpers", () => {
  it("scores retention from reps and lapses", () => {
    expect(retentionScore(0, 0)).toBe(0);
    expect(retentionScore(4, 0)).toBe(100);
    expect(retentionScore(1, 1)).toBe(50);
  });

  it("treats missing or past due dates as due", () => {
    expect(isDue(undefined)).toBe(true);
    expect(isDue(new Date(Date.now() - 1000).toISOString())).toBe(true);
    expect(isDue(new Date(Date.now() + 86_400_000).toISOString())).toBe(false);
  });
});
