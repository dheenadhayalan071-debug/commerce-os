/**
 * A small, honest exchange.
 *
 * This is not a price chart that wiggles — it is the actual mechanism from
 * Business Studies ch. 10: a limit order book, price-time priority, partial fills,
 * price improvement, circuit limits, T+1 settlement, and a portfolio that has to
 * reconcile. The numbers a student sees are produced by the same rules a real
 * exchange uses, simplified only where the syllabus simplifies them.
 *
 * Deterministic by design: given a seed, every run is identical, so the tests can
 * assert on paisa.
 */

export type Side = "buy" | "sell";
export type OrderType = "limit" | "market";

export interface Order {
  id: string;
  side: Side;
  type: OrderType;
  price: number | null;
  qty: number;
  filled: number;
  seq: number;
  day: number;
}

export interface Trade {
  price: number;
  qty: number;
  seq: number;
  side: Side;
}

export type RejectReason = "circuit" | "no-liquidity" | "funds" | "settle" | "holdings" | "invalid";

export interface PlaceResult {
  ok: boolean;
  reason?: RejectReason;
  message?: string;
  fills: { price: number; qty: number }[];
  order: Order | null;
  rested: boolean;
}

export interface ExchangeSnapshot {
  day: number;
  symbol: string;
  lastPrice: number;
  prevClose: number;
  upper: number;
  lower: number;
  bestBid: number | null;
  bestAsk: number | null;
  bids: Order[];
  asks: Order[];
  cash: number;
  inTransit: number;
  holdings: number;
  locked: number;
  avgCost: number;
  realised: number;
  unrealised: number;
  equity: number;
  trades: Trade[];
  news: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Deterministic PRNG — a simulator that changes every reload cannot be taught from. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEWS_UP = [
  "Quarterly results beat estimates — buyers step in.",
  "Broker upgrade: target price raised.",
  "Index inclusion announced; passive funds must buy.",
  "Large order from an institutional investor hits the book.",
];
const NEWS_DOWN = [
  "Regulator opens an inquiry — sellers dominate.",
  "Guidance cut for the next quarter.",
  "A large holder offloads a block.",
  "Sector-wide sell-off drags the stock down.",
];

export class Exchange {
  symbol: string;
  day = 1;
  cash: number;
  holdings = 0;
  locked = 0;
  avgCost = 0;
  realised = 0;
  inTransit = 0;
  pendingShares = 0;
  pendingCost = 0;
  lastPrice: number;
  prevClose: number;
  circuitPct: number;
  bids: Order[] = [];
  asks: Order[] = [];
  trades: Trade[] = [];
  news: string[] = [];

  private seq = 0;
  private orderSeq = 0;
  private fair: number;
  private rng: () => number;

  constructor(opts: { symbol?: string; open?: number; cash?: number; circuitPct?: number; seed?: number } = {}) {
    this.symbol = opts.symbol ?? "NOVA";
    this.lastPrice = opts.open ?? 100;
    this.prevClose = this.lastPrice;
    this.fair = this.lastPrice;
    this.cash = opts.cash ?? 100_000;
    this.circuitPct = opts.circuitPct ?? 0.1;
    this.rng = mulberry32(opts.seed ?? 7);
    this.seedLiquidity();
  }

  get upper() {
    return round2(this.prevClose * (1 + this.circuitPct));
  }

  get lower() {
    return round2(this.prevClose * (1 - this.circuitPct));
  }

  private nextSeq() {
    this.seq += 1;
    return this.seq;
  }

  bestBid(): Order | null {
    return this.bids[0] ?? null;
  }

  bestAsk(): Order | null {
    return this.asks[0] ?? null;
  }

  private sortBooks() {
    this.bids.sort((a, b) => b.price! - a.price! || a.seq - b.seq);
    this.asks.sort((a, b) => a.price! - b.price! || a.seq - b.seq);
  }

  /**
   * The counterparties. Without resting liquidity, every order would "fail to
   * execute", which teaches nothing — so a market maker quotes three levels each
   * way around fair value and inside the price band.
   */
  seedLiquidity() {
    this.bids = [];
    this.asks = [];
    const step = Math.max(0.05, round2(this.fair * 0.004));
    for (let level = 0; level < 3; level++) {
      const qty = 50 + Math.round(this.rng() * 150);
      const bidPx = clamp(round2(this.fair - step * (level + 1)), this.lower, this.upper);
      const askPx = clamp(round2(this.fair + step * (level + 1)), this.lower, this.upper);
      this.bids.push({
        id: `mm-b${level}-${this.day}`,
        side: "buy",
        type: "limit",
        price: bidPx,
        qty,
        filled: 0,
        seq: this.nextSeq(),
        day: this.day,
      });
      this.asks.push({
        id: `mm-s${level}-${this.day}`,
        side: "sell",
        type: "limit",
        price: askPx,
        qty: 50 + Math.round(this.rng() * 150),
        filled: 0,
        seq: this.nextSeq(),
        day: this.day,
      });
    }
    this.sortBooks();
    const bid = this.bestBid();
    const ask = this.bestAsk();
    if (bid?.price != null && ask?.price != null) this.lastPrice = round2((bid.price + ask.price) / 2);
  }

  availableToSell() {
    return Math.max(0, this.holdings - this.locked);
  }

  place(input: { side: Side; type: OrderType; price?: number; qty: number }): PlaceResult {
    const { side, type } = input;
    const qty = Math.floor(input.qty);
    const fail = (reason: RejectReason, message: string): PlaceResult => ({
      ok: false,
      reason,
      message,
      fills: [],
      order: null,
      rested: false,
    });

    if (!Number.isFinite(qty) || qty <= 0) return fail("invalid", "Quantity must be a whole number of shares.");
    if (type === "limit" && (!input.price || input.price <= 0)) return fail("invalid", "A limit order needs a price.");

    const price = type === "limit" ? round2(input.price!) : null;

    if (price != null && (price > this.upper || price < this.lower)) {
      return fail(
        "circuit",
        `₹${price.toFixed(2)} is outside today's band (₹${this.lower.toFixed(2)}–₹${this.upper.toFixed(2)}). The exchange rejects it — that is the circuit limit doing its job.`
      );
    }

    if (side === "sell") {
      if (this.holdings === 0 && this.pendingShares === 0) {
        return fail("holdings", "You hold no shares to sell. Buy one day, sell the next — that is T+1.");
      }
      if (qty > this.availableToSell()) {
        if (this.pendingShares > 0) {
          return fail(
            "settle",
            `You bought ${this.pendingShares} share(s) today. Under T+1 they settle tomorrow, so they cannot be sold yet.`
          );
        }
        return fail(
          "holdings",
          this.locked > 0
            ? `${this.locked} share(s) are already committed to a pending sale; ${this.availableToSell()} are free.`
            : `You can sell ${this.availableToSell()} share(s), not ${qty}.`
        );
      }
    }

    if (side === "buy") {
      const estimate = price ?? this.bestAsk()?.price ?? this.lastPrice;
      const needed = estimate * qty;
      if (needed > this.cash) {
        return fail(
          "funds",
          `That would need about ₹${needed.toLocaleString("en-IN")} and you have ₹${this.cash.toLocaleString("en-IN")}.`
        );
      }
    }

    const opposite = side === "buy" ? this.asks : this.bids;
    const fills: { price: number; qty: number }[] = [];
    let remaining = qty;
    let spent = 0;

    while (remaining > 0 && opposite.length > 0) {
      const maker = opposite[0];
      if (maker.price == null) break;
      const crosses = type === "market" || (side === "buy" ? maker.price <= price! : maker.price >= price!);
      if (!crosses) break;
      const take = Math.min(remaining, maker.qty - maker.filled);
      if (side === "buy" && spent + take * maker.price > this.cash) break;

      // Price improvement is real: the trade happens at the resting order's price,
      // which for an aggressive limit order is better than the price you asked for.
      fills.push({ price: maker.price, qty: take });
      this.trades.push({ price: maker.price, qty: take, seq: this.nextSeq(), side });
      maker.filled += take;
      remaining -= take;
      spent += maker.price * take;
      this.lastPrice = maker.price;
      if (maker.filled >= maker.qty) opposite.shift();
    }

    this.sortBooks();

    if (side === "buy") {
      this.cash = round2(this.cash - spent);
      this.pendingShares += qty - remaining;
      this.pendingCost = round2(this.pendingCost + spent);
    } else {
      const sold = qty - remaining;
      this.locked += sold;
      this.realised = round2(this.realised + (this.fillsAverage(fills) - this.avgCost) * sold);
      this.inTransit = round2(this.inTransit + spent);
    }

    let rested = false;
    let restingOrder: Order | null = null;
    let reason: RejectReason | undefined;
    let message: string | undefined;

    if (remaining > 0 && type === "limit") {
      this.orderSeq += 1;
      const order: Order = {
        id: `o${this.orderSeq}`,
        side,
        type,
        price,
        qty,
        filled: qty - remaining,
        seq: this.nextSeq(),
        day: this.day,
      };
      (side === "buy" ? this.bids : this.asks).push(order);
      this.sortBooks();
      rested = true;
      restingOrder = order;
      if (fills.length) message = `${qty - remaining} filled, ${remaining} resting in the book.`;
    } else if (remaining > 0 && type === "market") {
      reason = "no-liquidity";
      message = `Only ${qty - remaining} of ${qty} could be filled — a market order takes whatever is there and cancels the rest. That is slippage.`;
    }

    if (!fills.length && type === "market") {
      return { ok: false, reason: "no-liquidity", message, fills, order: null, rested: false };
    }

    return {
      ok: true,
      reason,
      message,
      fills,
      order: restingOrder,
      rested,
    };
  }

  private fillsAverage(fills: { price: number; qty: number }[]) {
    const total = fills.reduce((s, f) => s + f.price * f.qty, 0);
    const qty = fills.reduce((s, f) => s + f.qty, 0);
    return qty ? total / qty : this.lastPrice;
  }

  /** Roll to the next session: T+1 settlement, a new price band, fresh liquidity. */
  nextDay() {
    const settledShares = this.pendingShares;
    if (settledShares > 0) {
      const priorValue = this.avgCost * this.holdings;
      this.holdings += settledShares;
      this.avgCost = round2((priorValue + this.pendingCost) / this.holdings);
    }
    if (this.locked > 0) {
      this.holdings = Math.max(0, this.holdings - this.locked);
      this.locked = 0;
    }
    this.cash = round2(this.cash + this.inTransit);
    this.inTransit = 0;
    this.pendingShares = 0;
    this.pendingCost = 0;

    this.day += 1;
    this.prevClose = this.lastPrice;

    const shock = this.rng() < 0.18 ? (this.rng() - 0.5) * 0.14 : (this.rng() - 0.5) * 0.05;
    this.fair = round2(clamp(this.fair * (1 + shock), this.lower, this.upper));
    const pool = shock >= 0 ? NEWS_UP : NEWS_DOWN;
    this.news.unshift(`Day ${this.day}: ${pool[Math.floor(this.rng() * pool.length)]}`);
    this.news = this.news.slice(0, 4);

    this.seedLiquidity();
    return { day: this.day, lastPrice: this.lastPrice };
  }

  unrealised() {
    return round2((this.lastPrice - this.avgCost) * this.availableToSell());
  }

  equity() {
    return round2(this.cash + this.inTransit + this.holdings * this.lastPrice);
  }

  snapshot(): ExchangeSnapshot {
    return {
      day: this.day,
      symbol: this.symbol,
      lastPrice: this.lastPrice,
      prevClose: this.prevClose,
      upper: this.upper,
      lower: this.lower,
      bestBid: this.bestBid()?.price ?? null,
      bestAsk: this.bestAsk()?.price ?? null,
      bids: this.bids.slice(0, 5),
      asks: this.asks.slice(0, 5),
      cash: this.cash,
      inTransit: this.inTransit,
      holdings: this.holdings,
      locked: this.locked,
      avgCost: this.avgCost,
      realised: this.realised,
      unrealised: this.unrealised(),
      equity: this.equity(),
      trades: this.trades.slice(-8),
      news: this.news.slice(),
    };
  }
}
