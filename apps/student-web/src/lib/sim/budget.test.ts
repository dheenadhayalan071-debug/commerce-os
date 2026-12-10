import { describe, expect, it } from "vitest";
import { BUDGET_HEADS, budgetOutcome } from "./budget";

describe("budget allocator", () => {
  it("caps every head at its ceiling", () => {
    const over = Object.fromEntries(BUDGET_HEADS.map((h) => [h.id, h.max + 50]));
    const out = budgetOutcome(100, over, BUDGET_HEADS);
    const ceiling = BUDGET_HEADS.reduce((s, h) => s + h.max, 0);
    expect(out.spend).toBe(ceiling);
  });

  it("names a deficit as a deficit", () => {
    const out = budgetOutcome(100, { infra: 40, health: 30, edu: 30, subsidy: 35, defence: 25 }, BUDGET_HEADS);
    expect(out.spend).toBe(160);
    expect(out.deficit).toBe(60); // spending 160 against revenue of 100
    expect(out.crowding).toBe(true);
  });

  it("counts the multiplier by head, not by total", () => {
    const out = budgetOutcome(100, { infra: 10, subsidy: 10 }, BUDGET_HEADS);
    expect(out.growthImpact).toBeCloseTo(10 * 1.7 + 10 * 0.9, 1);
  });

  it("is silent about crowding when the deficit is small", () => {
    const out = budgetOutcome(100, { infra: 20 }, BUDGET_HEADS);
    expect(out.deficit).toBe(-80); // a surplus
    expect(out.crowding).toBe(false);
  });
});
