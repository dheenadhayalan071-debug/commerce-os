"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { BUDGET_HEADS, budgetOutcome } from "@/lib/sim/budget";
import { SIMS } from "@/content/sims";
import { Missions } from "@/components/sim/LoanSim";
import { cn, formatINR } from "@/lib/utils";

const sim = SIMS.find((s) => s.id === "budget")!;
const REVENUE = 100; // ₹ lakh, for arithmetic a student can hold in their head

export default function BudgetSim() {
  const [alloc, setAlloc] = useState<Record<string, number>>({ infra: 20, health: 15, edu: 15, subsidy: 10, defence: 10 });
  const [done, setDone] = useState<string[]>([]);
  const out = useMemo(() => budgetOutcome(REVENUE, alloc, BUDGET_HEADS), [alloc]);

  const touch = (next: Record<string, number>) => {
    setAlloc(next);
    const o = budgetOutcome(REVENUE, next, BUDGET_HEADS);
    setDone((prev) => {
      const add: string[] = [];
      if (o.spend <= REVENUE && !prev.includes("balance")) add.push("balance");
      if (o.growthImpact >= 45 && !prev.includes("multiplier")) add.push("multiplier");
      if (o.crowding && !prev.includes("deficit")) add.push("deficit");
      return [...prev, ...add];
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-ink">{sim.title}</h3>
        <p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-muted">{sim.blurb}</p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">
          Allocate — revenue is {formatINR(REVENUE, 0)} lakh
        </p>
        <div className="mt-2 space-y-2.5">
          {BUDGET_HEADS.map((head) => {
            const value = alloc[head.id] ?? 0;
            return (
              <div key={head.id}>
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-semibold text-ink">{head.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-ink-soft">
                    {value} / {head.max} lakh
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={head.max}
                  step={1}
                  value={value}
                  aria-label={head.label}
                  onChange={(e) => touch({ ...alloc, [head.id]: Number(e.target.value) })}
                  className="mt-0.5 w-full min-w-0 accent-[var(--brand,#0b5d46)]"
                />
                <p className="text-[9.5px] text-muted">
                  ×{head.multiplier} — {head.note}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Cell label="Spending" value={`${out.spend} lakh`} />
        <Cell
          label={out.deficit >= 0 ? "Deficit" : "Surplus"}
          value={`${Math.abs(out.deficit)} lakh`}
          tone={out.deficit > 0 ? "bad" : "good"}
        />
        <Cell label="Deficit % of revenue" value={`${out.deficitPct}%`} tone={out.crowding ? "bad" : undefined} />
        <Cell label="Growth impact" value={`${out.growthImpact}`} tone="good" />
      </div>

      {out.crowding && (
        <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Borrowing this much crowds out private credit: the government is competing with firms for the same
          savings, and interest rates rise. That is the cost of a deficit, not a footnote.
        </p>
      )}

      <Missions sim={sim} done={done} />
    </div>
  );
}

function Cell({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p
        className={cn(
          "font-display text-[13.5px] font-semibold tabular-nums",
          tone === "bad" ? "text-rose-700" : tone === "good" ? "text-emerald-700" : "text-ink"
        )}
      >
        {value}
      </p>
    </div>
  );
}
