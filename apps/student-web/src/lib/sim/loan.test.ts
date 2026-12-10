import { describe, expect, it } from "vitest";
import { crossoverMonth, emi, schedule, summarise } from "./loan";

describe("EMI and amortisation", () => {
  it("computes the standard EMI", () => {
    // ₹5,00,000 at 10% over 60 months
    expect(emi(500_000, 10, 60)).toBeCloseTo(10_623.52, 1);
  });

  it("handles a zero-interest loan without dividing by zero", () => {
    expect(emi(120_000, 0, 12)).toBe(10_000);
  });

  it("pays the loan off exactly", () => {
    const { rows } = summarise(500_000, 10, 60);
    expect(rows).toHaveLength(60);
    expect(rows[rows.length - 1].closing).toBe(0);
  });

  it("keeps interest and principal summing to the payment", () => {
    for (const row of schedule(300_000, 8.5, 24)) {
      expect(row.interest + row.principal).toBeCloseTo(emi(300_000, 8.5, 24), 0);
    }
  });

  it("shows cumulative interest overtaking principal only part-way in", () => {
    const rows = schedule(2_000_000, 7, 180);
    expect(rows[0].interest).toBeGreaterThan(0);
    expect(rows[0].principal).toBeGreaterThan(0);
    const crossover = crossoverMonth(rows);
    expect(crossover).not.toBeNull();
    expect(crossover!).toBeGreaterThan(12);
    expect(crossover!).toBeLessThan(180);
  });

  it("reports total interest as a real number, not a placeholder", () => {
    const s = summarise(500_000, 10, 60);
    expect(s.totalInterest).toBeCloseTo(137_411, -2);
    expect(s.totalPayment).toBeCloseTo(500_000 + s.totalInterest, 1);
  });
});
