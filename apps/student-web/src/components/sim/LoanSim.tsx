"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { crossoverMonth, summarise } from "@/lib/sim/loan";
import { SIMS } from "@/content/sims";
import { cn, formatINR } from "@/lib/utils";

const sim = SIMS.find((s) => s.id === "loan")!;

export default function LoanSim() {
  const [principal, setPrincipal] = useState(500_000);
  const [rate, setRate] = useState(10);
  const [months, setMonths] = useState(60);
  const [done, setDone] = useState<string[]>([]);
  const [base, setBase] = useState<{ interest: number; months: number } | null>(null);

  const loan = useMemo(() => summarise(principal, rate, months), [principal, rate, months]);
  const crossover = useMemo(() => crossoverMonth(loan.rows), [loan.rows]);
  const years = useMemo(() => {
    const out: { year: number; interest: number; principal: number }[] = [];
    for (const row of loan.rows) {
      const y = Math.ceil(row.month / 12);
      const slot = (out[y - 1] ??= { year: y, interest: 0, principal: 0 });
      slot.interest += row.interest;
      slot.principal += row.principal;
    }
    return out;
  }, [loan.rows]);
  const peak = Math.max(...years.map((y) => y.interest + y.principal), 1);

  const mark = (id: string) => setDone((prev) => (prev.includes(id) ? prev : [...prev, id]));

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-ink">{sim.title}</h3>
        <p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-muted">{sim.blurb}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Loan" value={formatINR(principal, 0)} min={100_000} max={5_000_000} step={50_000} raw={principal} onChange={setPrincipal} />
        <Slider label="Interest rate" value={`${rate}% p.a.`} min={6} max={15} step={0.5} raw={rate} onChange={setRate} />
        <Slider
          label="Tenure"
          value={`${months} months`}
          min={12}
          max={240}
          step={12}
          raw={months}
          onChange={(v) => {
            setMonths(v);
            if (base && Math.abs(v * 2 - base.months) <= 12) mark("halve");
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="EMI" value={formatINR(loan.emi)} />
        <Stat label="Total interest" value={formatINR(loan.totalInterest)} tone />
        <Stat label="Total paid" value={formatINR(loan.totalPayment)} />
        <Stat
          label="Interest as % of loan"
          value={`${Math.round((loan.totalInterest / principal) * 100)}%`}
          tone
        />
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="flex items-baseline justify-between">
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">Where the money goes, by year</p>
          <div className="flex gap-2 text-[9px] font-semibold text-muted">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-rose-400" /> interest
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-emerald-600" /> principal
            </span>
          </div>
        </div>
        <div className="mt-2 space-y-1">
          {years.map((y) => (
            <div key={y.year} className="flex items-center gap-2">
              <span className="w-8 shrink-0 text-[9.5px] tabular-nums text-muted">Y{y.year}</span>
              <div className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full bg-rose-400" style={{ width: `${(y.interest / peak) * 100}%` }} />
                <div className="h-full bg-emerald-600" style={{ width: `${(y.principal / peak) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
          {crossover
            ? `Cumulative principal finally overtakes cumulative interest in month ${crossover}. Before that, every EMI is mostly rent on someone else's money.`
            : "On this tenure the interest never stops outstripping principal — that is a warning, not an amortisation schedule."}
        </p>
        <button
          onClick={() => {
            setBase({ interest: loan.totalInterest, months });
            mark("crossover");
          }}
          className="mt-2 rounded-lg border border-line px-2.5 py-1 text-[10.5px] font-semibold text-muted hover:border-brand/40 hover:text-ink"
        >
          Remember this loan, then halve the tenure
        </button>
        {base && (
          <p className="mt-2 rounded-lg border border-line bg-paper-deep/40 px-2.5 py-2 text-[11px] leading-relaxed text-ink-soft">
            Halving the tenure cuts total interest from {formatINR(base.interest)} to {formatINR(loan.totalInterest)} —
            a difference of {formatINR(base.interest - loan.totalInterest)}. The EMI rises; the rent falls.
          </p>
        )}
      </div>

      <Missions sim={sim} done={done} />
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  raw,
  onChange,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  raw: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-2.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted">{label}</span>
        <span className="text-[11.5px] font-semibold tabular-nums text-ink">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={raw}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full min-w-0 accent-[var(--brand,#0b5d46)]"
        aria-label={label}
      />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: boolean }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("font-display text-[13px] font-semibold tabular-nums", tone ? "text-rose-700" : "text-ink")}>
        {value}
      </p>
    </div>
  );
}

export function Missions({ sim, done }: { sim: { missions: { id: string; title: string; goal: string }[] }; done: string[] }) {
  return (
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
  );
}
