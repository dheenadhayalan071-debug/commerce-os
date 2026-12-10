"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { LEDGER_ACCOUNTS, LEDGER_ENTRIES, SIMS } from "@/content/sims";
import { Missions } from "@/components/sim/LoanSim";
import { cn } from "@/lib/utils";

const sim = SIMS.find((s) => s.id === "ledger")!;

export default function LedgerDrill() {
  const [index, setIndex] = useState(0);
  const [debit, setDebit] = useState("");
  const [credit, setCredit] = useState("");
  const [checked, setChecked] = useState<null | { ok: boolean }>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState<string[]>([]);

  const entry = LEDGER_ENTRIES[index];
  const finished = index >= LEDGER_ENTRIES.length;

  const check = () => {
    if (!debit || !credit) return;
    const ok = debit === entry.debit && credit === entry.credit;
    setChecked({ ok });
    if (ok) {
      const next = score + 1;
      setScore(next);
      if (next >= 6 && !done.includes("six")) setDone((d) => [...d, "six"]);
      if (next >= 7 && !done.includes("all")) setDone((d) => [...d, "all"]);
    }
  };

  const advance = () => {
    setIndex((i) => i + 1);
    setChecked(null);
    setDebit("");
    setCredit("");
  };

  const reset = () => {
    setIndex(0);
    setScore(0);
    setChecked(null);
    setDebit("");
    setCredit("");
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-semibold text-ink">{sim.title}</h3>
        <p className="mt-1 max-w-lg text-[11.5px] leading-relaxed text-muted">{sim.blurb}</p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted">
          <span>
            Entry {Math.min(index + 1, LEDGER_ENTRIES.length)} of {LEDGER_ENTRIES.length}
          </span>
          <span className="tabular-nums">
            {score} correct
          </span>
        </div>

        {finished ? (
          <div className="py-4 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              {score} of {LEDGER_ENTRIES.length}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">
              {score === LEDGER_ENTRIES.length
                ? "Every entry posted. That is a full appropriation account."
                : "Read the ones you missed — the trap is almost always appropriations versus expenses."}
            </p>
            <button onClick={reset} className="mt-3 rounded-lg bg-brand px-3 py-1.5 text-[11.5px] font-semibold text-paper">
              Run it again
            </button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-[12.5px] font-medium leading-relaxed text-ink">{entry.narration}</p>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Debit
                <select
                  value={debit}
                  onChange={(e) => {
                    setDebit(e.target.value);
                    setChecked(null);
                  }}
                  className="mt-1 w-full min-w-0 rounded-lg border border-line bg-paper px-2 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-brand/50"
                >
                  <option value="">Choose an account…</option>
                  {LEDGER_ACCOUNTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Credit
                <select
                  value={credit}
                  onChange={(e) => {
                    setCredit(e.target.value);
                    setChecked(null);
                  }}
                  className="mt-1 w-full min-w-0 rounded-lg border border-line bg-paper px-2 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-brand/50"
                >
                  <option value="">Choose an account…</option>
                  {LEDGER_ACCOUNTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {checked && (
              <div
                className={cn(
                  "mt-2 rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed",
                  checked.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"
                )}
              >
                <p className="mb-1 flex items-center gap-1 font-semibold">
                  {checked.ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  {checked.ok ? "Correct." : `Not quite — it is ${LEDGER_ACCOUNTS.find((a) => a.id === entry.debit)?.label} Dr. to ${LEDGER_ACCOUNTS.find((a) => a.id === entry.credit)?.label} Cr.`}
                </p>
                <p>{entry.why}</p>
              </div>
            )}

            <div className="mt-2 flex gap-2">
              {!checked ? (
                <button
                  onClick={check}
                  disabled={!debit || !credit}
                  className="rounded-lg bg-brand px-3 py-1.5 text-[11.5px] font-semibold text-paper disabled:opacity-40"
                >
                  Check entry
                </button>
              ) : (
                <button onClick={advance} className="rounded-lg bg-brand px-3 py-1.5 text-[11.5px] font-semibold text-paper">
                  Next entry
                </button>
              )}
              <button onClick={reset} className="rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-semibold text-muted">
                Restart
              </button>
            </div>
          </>
        )}
      </div>

      <Missions sim={sim} done={done} />
    </div>
  );
}
