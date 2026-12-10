import { describe, expect, it } from "vitest";
import { Exchange, type Order } from "./exchange";

function make() {
  return new Exchange({ open: 100, cash: 100_000, circuitPct: 0.1, seed: 7 });
}

function ask(price: number, qty: number, seq: number): Order {
  return { id: `a${seq}`, side: "sell", type: "limit", price, qty, filled: 0, seq, day: 1 };
}

function bid(price: number, qty: number, seq: number): Order {
  return { id: `b${seq}`, side: "buy", type: "limit", price, qty, filled: 0, seq, day: 1 };
}

describe("exchange — matching", () => {
  it("fills an aggressive buy at the resting price, not the limit price", () => {
    const ex = make();
    ex.asks = [ask(99.5, 100, 1)];
    const before = ex.cash;
    const res = ex.place({ side: "buy", type: "limit", price: 101, qty: 50 });
    expect(res.ok).toBe(true);
    expect(res.fills).toEqual([{ price: 99.5, qty: 50 }]);
    expect(ex.cash).toBeCloseTo(before - 50 * 99.5, 2);
  });

  it("rests the unfilled remainder in the book", () => {
    const ex = make();
    ex.asks = [ask(100, 100, 1)];
    const res = ex.place({ side: "buy", type: "limit", price: 100, qty: 150 });
    expect(res.fills).toHaveLength(1);
    expect(res.rested).toBe(true);
    const resting = ex.bids.find((o) => o.id.startsWith("o"));
    expect(resting?.filled).toBe(100);
    expect(resting?.qty).toBe(150);
  });

  it("honours price-time priority at an equal price", () => {
    const ex = make();
    ex.asks = [ask(100, 40, 1), ask(100, 40, 2)];
    const res = ex.place({ side: "buy", type: "market", qty: 40 });
    // the first order in the queue is the one that fills
    expect(ex.asks).toHaveLength(1);
    expect(ex.asks[0].id).toBe("a2");
    expect(res.fills).toEqual([{ price: 100, qty: 40 }]);
  });

  it("walks the ladder on a market order, and that is slippage", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1), ask(100.5, 10, 2), ask(101, 10, 3)];
    const res = ex.place({ side: "buy", type: "market", qty: 25 });
    expect(res.fills).toEqual([
      { price: 100, qty: 10 },
      { price: 100.5, qty: 10 },
      { price: 101, qty: 5 },
    ]);
    expect(ex.lastPrice).toBe(101);
  });

  it("refuses a market order into an empty book instead of inventing a fill", () => {
    const ex = make();
    ex.asks = [];
    const res = ex.place({ side: "buy", type: "market", qty: 10 });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("no-liquidity");
  });

  it("rejects a limit price outside the circuit band", () => {
    const ex = make();
    const res = ex.place({ side: "buy", type: "limit", price: 120, qty: 10 });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("circuit");
    expect(res.message).toContain("110.00");
  });

  it("refuses an order the account cannot fund", () => {
    const ex = make();
    ex.cash = 500;
    const res = ex.place({ side: "buy", type: "limit", price: 100, qty: 100 });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("funds");
  });
});

describe("exchange — settlement and portfolio", () => {
  it("will not let you sell what has not settled — T+1", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    const res = ex.place({ side: "sell", type: "market", qty: 10 });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("settle");
  });

  it("settles shares and cash on the next session", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    expect(ex.holdings).toBe(0);
    ex.nextDay();
    expect(ex.holdings).toBe(10);
    expect(ex.avgCost).toBeCloseTo(100, 2);
  });

  it("realises profit against average cost", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    ex.nextDay();
    ex.bids = [bid(120, 10, 99)];
    // 120 is outside a ±10% band anchored at the new previous close, so set the close first
    ex.prevClose = 118;
    const res = ex.place({ side: "sell", type: "market", qty: 10 });
    expect(res.ok).toBe(true);
    expect(ex.realised).toBeCloseTo(200, 2);
    expect(ex.inTransit).toBeCloseTo(1200, 2);
  });

  it("weights average cost across two sessions", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    ex.nextDay();
    ex.asks = [ask(110, 10, 2)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    ex.nextDay();
    expect(ex.holdings).toBe(20);
    expect(ex.avgCost).toBeCloseTo(105, 2);
  });

  it("never reports an equity it cannot back with cash plus shares", () => {
    const ex = make();
    ex.asks = [ask(100, 10, 1)];
    ex.place({ side: "buy", type: "market", qty: 10 });
    ex.nextDay();
    expect(ex.equity()).toBeCloseTo(ex.cash + ex.holdings * ex.lastPrice + ex.inTransit, 2);
  });

  it("is deterministic for a given seed", () => {
    const a = make();
    const b = make();
    for (let i = 0; i < 5; i++) {
      a.nextDay();
      b.nextDay();
    }
    expect(a.snapshot()).toEqual(b.snapshot());
  });
});
