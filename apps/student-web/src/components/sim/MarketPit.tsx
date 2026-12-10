"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { DEFAULT_MARKET, atPrice, equilibrium, taxImpact } from "@/lib/sim/market";
import { SIMS } from "@/content/sims";
import { cn } from "@/lib/utils";

const sim = SIMS.find((s) => s.id === "pit")!;

export default function MarketPit() {
  const [price, setPrice] = useState(70);
  const [tax, setTax] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const params = useMemo(() => ({ ...DEFAULT_MARKET, tax }), [tax]);
  const market = useMemo(() => atPrice(price, params), [price, params]);
  const eq = useMemo(() => equilibrium(params), [params]);
  const impact = useMemo(() => taxImpact(DEFAULT_MARKET, tax), [tax]);

  const mark = (id: string) => setDone((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const max = Math.max(market.demanded, market.supplied, 120);

  const setAndCheck = (value: number) => {
    setPrice(value);
    const now = atPrice(value, params);
    if (Math.abs(value - eq.price) <= 1 && !done.includes("clear")) mark("clear");
    if (now.gap >= 50 && !done.includes("surplus")) mark("surplus");
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-ink">{sim.title}</h3>
        <p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-muted">{sim.blurb}</p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="flex items-baseline justify-between">
          <label htmlFor="pit-price" className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Ask price
          </label>
          <span className="font-display text-lg font-semibold tabular-nums text-ink">₹{price}</span>
        </div>
        <input
          id="pit-price"
          type="range"
          min={10}
          max={90}
          step={1}
          value={price}
          onChange={(e) => setAndCheck(Number(e.target.value))}
          className="mt-1 w-full min-w-0 accent-[var(--brand,#0b5d46)]"
        />

        <div className="mt-3 space-y-2">
          <Bar label="Buyers want" value={market.demanded} max={max} tone="sky" />
          <Bar label="Sellers bring" value={market.supplied} max={max} tone="brand" />
        </div>

        <p
          className={cn(
            "mt-3 rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed",
            market.state === "clear" && "border-emerald-200 bg-emerald-50 text-emerald-900",
            market.state === "surplus" && "border-amber-200 bg-amber-50 text-amber-900",
            market.state === "shortage" && "border-rose-200 bg-rose-50 text-rose-900"
          )}
        >
          {market.state === "clear" &&
            `Cleared at ₹${price}. ${market.demanded} units change hands and nobody is left waiting.`}
          {market.state === "surplus" &&
            `Surplus of ${market.gap} units. At ₹${price} sellers bring ${market.supplied} but buyers only want ${market.demanded}. This is exactly what a high MSP creates — grain nobody buys.`}
          {market.state === "shortage" &&
            `Shortage of ${Math.abs(market.gap)} units. Buyers want ${market.demanded}; sellers only bring ${market.supplied}. Price gets bid up toward the clearing level.`}
        </p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Tax on sellers</span>
          <div className="flex gap-1">
            {[0, 5, 10].map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTax(t);
                  if (t > 0) mark("tax");
                }}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10.5px] font-semibold",
                  tax === t ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted"
                )}
              >
                ₹{t}
              </button>
            ))}
          </div>
        </div>
        {tax > 0 ? (
          <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
            The clearing price rises by ₹{impact.priceRise} and {impact.qtyFall} units stop being traded. Notice
            the whole tax does not land on the buyer — sellers absorb the rest. That split is tax incidence.
          </p>
        ) : (
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            No tax. Clearing price is ₹{eq.price} at {eq.qty} units — but don&apos;t read that until you have found it yourself.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">Missions</p>
        <ul className="mt-1.5 space-y-1.5">
          {sim.missions.map((m) => {
            const complete = done.includes(m.id);
            return (
              <li key={m.id} className="flex gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                    complete ? "border-brand bg-brand text-paper" : "border-line text-transparent"
                  )}
                  aria-hidden
                >
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className={cn("text-[11.5px] leading-relaxed", complete ? "text-muted line-through" : "text-ink-soft")}>
                  <span className="font-semibold text-ink">{m.title}.</span> {m.goal}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: "sky" | "brand" }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[10.5px]">
        <span className="font-semibold text-muted">{label}</span>
        <span className="font-mono tabular-nums text-ink">{value}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-deep">
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", tone === "sky" ? "bg-sky-600" : "bg-brand")}
          style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
        />
      </div>
    </div>
  );
}
