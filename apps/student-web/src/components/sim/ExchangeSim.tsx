"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, RefreshCw, RotateCcw } from "lucide-react";
import { Exchange, type PlaceResult } from "@/lib/sim/exchange";
import { SIMS } from "@/content/sims";
import { cn, formatINR } from "@/lib/utils";

const sim = SIMS.find((s) => s.id === "exchange")!;

type Feedback = { tone: "ok" | "bad" | "info"; text: string } | null;

export default function ExchangeSim() {
  const [engine, setEngine] = useState(() => new Exchange({ open: 100, cash: 100_000, circuitPct: 0.1 }));
  const [snap, setSnap] = useState(() => engine.snapshot());
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"limit" | "market">("limit");
  const [price, setPrice] = useState("100.40");
  const [qty, setQty] = useState("50");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [done, setDone] = useState<string[]>([]);

  const change = useMemo(() => snap.lastPrice - snap.prevClose, [snap.lastPrice, snap.prevClose]);
  const changePct = snap.prevClose ? (change / snap.prevClose) * 100 : 0;

  const mark = useCallback((id: string) => {
    setDone((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const submit = () => {
    const q = Number(qty);
    const p = type === "limit" ? Number(price) : undefined;
    const before = engine.snapshot().bestAsk;
    const result: PlaceResult = engine.place({ side, type, price: p, qty: q });

    if (!result.ok) {
      if (result.reason === "circuit") mark("circuit");
      setFeedback({ tone: "bad", text: result.message ?? "Order rejected." });
      setSnap(engine.snapshot());
      return;
    }

    const filled = result.fills.reduce((s, f) => s + f.qty, 0);
    const avg = filled ? result.fills.reduce((s, f) => s + f.price * f.qty, 0) / filled : 0;

    if (side === "buy" && filled > 0) mark("filled");
    if (side === "buy" && type === "market" && filled >= 200 && result.fills.length > 1) mark("slippage");
    if (side === "sell" && filled > 0) mark("settle");

    setFeedback({
      tone: result.rested || result.reason === "no-liquidity" ? "info" : "ok",
      text: !filled
        ? `No fill yet — your limit sits outside the book, so ${qty} share(s) are resting.`
        : result.message ??
          `${filled} share(s) at an average of ${formatINR(avg)}${
            before && type === "market" && avg > before ? " — above the best ask, so that was slippage." : "."
          }`,
    });
    setSnap(engine.snapshot());
  };

  const nextDay = () => {
    const settledShares = engine.pendingShares;
    const settledCash = engine.inTransit;
    const { day } = engine.nextDay();
    setSnap(engine.snapshot());
    setFeedback({
      tone: "info",
      text:
        settledShares || settledCash
          ? `Day ${day}. ${settledShares ? `${settledShares} share(s) credited` : ""}${
              settledShares && settledCash ? " and " : ""
            }${settledCash ? `${formatINR(settledCash)} of sale proceeds credited` : ""}. That is T+1.`
          : `Day ${day}. New price band, fresh liquidity.`,
    });
  };

  const restart = () => {
    const fresh = new Exchange({ open: 100, cash: 100_000, circuitPct: 0.1 });
    setEngine(fresh);
    setSnap(fresh.snapshot());
    setFeedback(null);
    setDone([]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-base font-semibold text-ink">{sim.title}</h3>
            <span className="rounded-full border border-line px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-muted">
              Day {snap.day}
            </span>
          </div>
          <p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-muted">{sim.blurb}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-semibold tabular-nums text-ink">{formatINR(snap.lastPrice)}</p>
          <p
            className={cn(
              "flex items-center justify-end gap-0.5 text-[11px] font-semibold tabular-nums",
              change >= 0 ? "text-emerald-700" : "text-rose-700"
            )}
          >
            {change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {change >= 0 ? "+" : "−"}
            {Math.abs(change).toFixed(2)} ({changePct.toFixed(1)}%)
          </p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
        {/* order book */}
        <div className="rounded-xl border border-line bg-surface p-3">
          <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-muted">
            <span>Order book</span>
            <span className="font-mono normal-case tracking-normal">
              band {formatINR(snap.lower)} – {formatINR(snap.upper)}
            </span>
          </div>
          <div className="mt-2 space-y-0.5">
            {[...snap.asks].reverse().map((o) => (
              <BookRow key={o.id} price={o.price!} qty={o.qty - o.filled} tone="ask" />
            ))}
            <div className="my-1 flex items-center justify-between border-y border-dashed border-line py-1 text-[10px] font-semibold text-muted">
              <span>spread</span>
              <span className="tabular-nums">
                {snap.bestBid != null && snap.bestAsk != null ? formatINR(snap.bestAsk - snap.bestBid) : "—"}
              </span>
            </div>
            {snap.bids.map((o) => (
              <BookRow key={o.id} price={o.price!} qty={o.qty - o.filled} tone="bid" />
            ))}
            {!snap.asks.length && !snap.bids.length && (
              <p className="py-3 text-center text-[11px] text-muted">Book is empty.</p>
            )}
          </div>
        </div>

        {/* ticket */}
        <div className="rounded-xl border border-line bg-surface p-3">
          <div className="flex gap-1 rounded-lg bg-paper-deep/60 p-1">
            {(["buy", "sell"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={cn(
                  "flex-1 rounded-md px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide transition",
                  side === s
                    ? s === "buy"
                      ? "bg-emerald-700 text-white"
                      : "bg-rose-700 text-white"
                    : "text-muted hover:text-ink"
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-2 flex gap-1">
            {(["limit", "market"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  "flex-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold capitalize transition",
                  type === t ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Price
              <input
                type="number"
                step="0.05"
                value={price}
                disabled={type === "market"}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full min-w-0 rounded-lg border border-line bg-paper px-2 py-1.5 font-mono text-[12.5px] tabular-nums text-ink outline-none focus:border-brand/50 disabled:opacity-40"
              />
            </label>
            <label className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Quantity
              <input
                type="number"
                step="10"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="mt-1 w-full min-w-0 rounded-lg border border-line bg-paper px-2 py-1.5 font-mono text-[12.5px] tabular-nums text-ink outline-none focus:border-brand/50"
              />
            </label>
          </div>

          <button
            onClick={submit}
            className={cn(
              "mt-2 w-full rounded-lg px-3 py-2 text-[12px] font-bold text-white transition",
              side === "buy" ? "bg-emerald-700 hover:bg-emerald-800" : "bg-rose-700 hover:bg-rose-800"
            )}
          >
            {type === "market" ? "Buy at market" : `${side === "buy" ? "Place buy" : "Place sell"} order`}
          </button>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {[50, 100, 200].map((q) => (
              <button
                key={q}
                onClick={() => setQty(String(q))}
                className="rounded-md border border-line px-2 py-1 text-[10px] font-semibold text-muted hover:border-brand/40 hover:text-ink"
              >
                {q}
              </button>
            ))}
            <button
              onClick={() => snap.bestAsk != null && setPrice(snap.bestAsk.toFixed(2))}
              className="ml-auto rounded-md border border-line px-2 py-1 text-[10px] font-semibold text-muted hover:border-brand/40 hover:text-ink"
            >
              Best ask
            </button>
            <button
              onClick={() => snap.bestBid != null && setPrice(snap.bestBid.toFixed(2))}
              className="rounded-md border border-line px-2 py-1 text-[10px] font-semibold text-muted hover:border-brand/40 hover:text-ink"
            >
              Best bid
            </button>
          </div>

          {feedback && (
            <p
              className={cn(
                "mt-2 rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed",
                feedback.tone === "ok" && "border-emerald-200 bg-emerald-50 text-emerald-900",
                feedback.tone === "bad" && "border-rose-200 bg-rose-50 text-rose-900",
                feedback.tone === "info" && "border-line bg-paper-deep/50 text-ink-soft"
              )}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>

      {/* portfolio */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="Cash" value={formatINR(snap.cash)} hint={snap.inTransit ? `+${formatINR(snap.inTransit)} settling` : undefined} />
        <Metric label="Holdings" value={`${snap.holdings} sh`} hint={snap.avgCost ? `avg ${formatINR(snap.avgCost)}` : "none yet"} />
        <Metric
          label="Unrealised"
          value={formatINR(snap.unrealised)}
          tone={snap.unrealised >= 0 ? "up" : "down"}
          hint="mark to market"
        />
        <Metric label="Realised" value={formatINR(snap.realised)} tone={snap.realised >= 0 ? "up" : "down"} hint="after selling" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={nextDay}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[11.5px] font-semibold text-paper hover:bg-brand-deep"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Next session (T+1)
        </button>
        <button
          onClick={restart}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-semibold text-muted hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
        <span className="ml-auto text-[10.5px] text-muted">
          Equity {formatINR(snap.equity)} · 1,00,000 at open
        </span>
      </div>

      {snap.news.length > 0 && (
        <div className="rounded-xl border border-line bg-surface px-3 py-2">
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">Tape</p>
          <ul className="mt-1 space-y-0.5">
            {snap.news.map((n) => (
              <li key={n} className="text-[11px] leading-relaxed text-ink-soft">
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border border-line bg-surface p-3">
        <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">Missions</p>
        <ul className="mt-1.5 space-y-1.5">
          {sim.missions.map((m) => {
            const complete = done.includes(m.id);
            return (
              <li key={m.id} className="flex gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px]",
                    complete ? "border-brand bg-brand text-paper" : "border-line text-transparent"
                  )}
                  aria-hidden
                >
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className={cn("text-[11.5px] leading-relaxed", complete ? "text-muted line-through" : "text-ink-soft")}>
                  <span className="font-semibold text-ink">{m.title}.</span> {m.goal}
                  {complete && <span className="sr-only"> (completed)</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function BookRow({ price, qty, tone }: { price: number; qty: number; tone: "bid" | "ask" }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-2 text-[11px] tabular-nums">
      <span className={cn("font-mono font-semibold", tone === "bid" ? "text-emerald-700" : "text-rose-700")}>
        {formatINR(price)}
      </span>
      <span className="text-right font-mono text-muted">{qty}</span>
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p
        className={cn(
          "font-display text-[13.5px] font-semibold tabular-nums",
          tone === "up" ? "text-emerald-700" : tone === "down" ? "text-rose-700" : "text-ink"
        )}
      >
        {value}
      </p>
      {hint && <p className="text-[9.5px] text-muted">{hint}</p>}
    </div>
  );
}
