import { describe, expect, it } from "vitest";
import { DEFAULT_MARKET, atPrice, equilibrium, quantityDemanded, quantitySupplied, taxImpact } from "./market";

describe("supply & demand pit", () => {
  it("clears at the price where the two sides meet", () => {
    const eq = equilibrium(DEFAULT_MARKET);
    expect(eq.price).toBe(45);
    expect(eq.qty).toBe(110);
  });

  it("reports a surplus above equilibrium and a shortage below it", () => {
    const high = atPrice(60, DEFAULT_MARKET);
    expect(high.state).toBe("surplus");
    expect(high.gap).toBe(60);
    const low = atPrice(30, DEFAULT_MARKET);
    expect(low.state).toBe("shortage");
    expect(low.gap).toBe(-60);
  });

  it("calls the equilibrium price a clear", () => {
    expect(atPrice(45, DEFAULT_MARKET).state).toBe("clear");
  });

  it("shows a tax raising price and shrinking quantity", () => {
    const impact = taxImpact(DEFAULT_MARKET, 10);
    expect(impact.before.price).toBe(45);
    expect(impact.after.price).toBe(50);
    expect(impact.priceRise).toBe(5);
    expect(impact.qtyFall).toBe(10);
  });

  it("never returns negative quantities", () => {
    expect(quantityDemanded(1000, DEFAULT_MARKET)).toBe(0);
    expect(quantitySupplied(0, { ...DEFAULT_MARKET, tax: 50 })).toBe(0);
  });
});
