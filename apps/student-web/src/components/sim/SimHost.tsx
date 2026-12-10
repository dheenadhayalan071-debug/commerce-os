"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui";
import type { SimDef } from "@/content/sims";

/**
 * The simulators are heavy and the chapter route is not. Each one is loaded on demand,
 * so a student reading chapter 4 of Political Science never downloads a matching engine.
 */
const ExchangeSim = dynamic(() => import("@/components/sim/ExchangeSim"), { loading: () => <Loading /> });
const MarketPit = dynamic(() => import("@/components/sim/MarketPit"), { loading: () => <Loading /> });
const LoanSim = dynamic(() => import("@/components/sim/LoanSim"), { loading: () => <Loading /> });
const LedgerDrill = dynamic(() => import("@/components/sim/LedgerDrill"), { loading: () => <Loading /> });
const BudgetSim = dynamic(() => import("@/components/sim/BudgetSim"), { loading: () => <Loading /> });

function Loading() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export default function SimHost({ sim }: { sim: SimDef }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-brand/20 bg-brand/[0.04] px-3 py-2.5">
        <p className="text-[9.5px] font-bold uppercase tracking-wider text-brand">What this teaches</p>
        <ul className="mt-1 grid gap-1 sm:grid-cols-2">
          {sim.teaches.map((t) => (
            <li key={t} className="text-[11px] leading-relaxed text-ink-soft">
              · {t}
            </li>
          ))}
        </ul>
      </div>
      {sim.id === "exchange" && <ExchangeSim />}
      {sim.id === "pit" && <MarketPit />}
      {sim.id === "loan" && <LoanSim />}
      {sim.id === "ledger" && <LedgerDrill />}
      {sim.id === "budget" && <BudgetSim />}
    </div>
  );
}
