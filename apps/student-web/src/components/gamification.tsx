"use client";

import Link from "next/link";
import { BookOpen, Clock, Compass, Flame, ShieldCheck, Sparkles, Target, Trophy } from "lucide-react";
import type { BadgeDefinition, LevelState } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const BADGE_ICON: Record<BadgeDefinition["icon"], React.ReactNode> = {
  spark: <Sparkles className="h-4 w-4" />,
  flame: <Flame className="h-4 w-4" />,
  target: <Target className="h-4 w-4" />,
  book: <BookOpen className="h-4 w-4" />,
  trophy: <Trophy className="h-4 w-4" />,
  compass: <Compass className="h-4 w-4" />,
  shield: <ShieldCheck className="h-4 w-4" />,
  clock: <Clock className="h-4 w-4" />,
};

export function XpBar({ level, className }: { level: LevelState; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{level.name}</p>
        <p className="text-[10.5px] text-muted">{level.xp.toLocaleString("en-IN")} XP</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={level.progress}
        aria-label={level.nextName ? `Progress to ${level.nextName}` : "Highest level reached"}
        className="mt-1 h-2 w-full overflow-hidden rounded-full bg-paper-deep"
      >
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-500 transition-[width] duration-700" style={{ width: `${level.progress}%` }} />
      </div>
      <p className="mt-1 text-[10px] text-muted">
        {level.nextName ? `${level.toNext.toLocaleString("en-IN")} XP to ${level.nextName}` : "Top level — keep it sharp"}
      </p>
    </div>
  );
}

export function BadgeShelf({ badges, limit = 5 }: { badges: BadgeDefinition[]; limit?: number }) {
  const earned = badges.filter((b) => b.earned);
  const next = badges.find((b) => !b.earned && b.progress > 0) ?? badges.find((b) => !b.earned) ?? null;
  const shown = earned.slice(0, limit);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">Badges</p>
        <p className="text-[10.5px] text-muted">
          {earned.length}/{badges.length}
        </p>
      </div>

      <ul className="mt-2 flex flex-wrap gap-2">
        {shown.map((b) => (
          <li
            key={b.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand-soft px-2.5 py-1 text-[10.5px] font-semibold text-brand"
            title={b.description}
          >
            {BADGE_ICON[b.icon]} {b.label}
          </li>
        ))}
        {shown.length === 0 && <li className="text-[11px] text-muted">Answer one question to earn your first.</li>}
      </ul>

      {next && (
        <div className="mt-3 rounded-xl border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-paper-deep text-muted">{BADGE_ICON[next.icon]}</span>
              {next.label}
            </p>
            <p className="text-[10.5px] font-semibold text-muted">{next.remaining}</p>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
            <div className="h-full rounded-full bg-ochre transition-[width] duration-700" style={{ width: `${next.progress}%` }} />
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">{next.description}</p>
        </div>
      )}
    </div>
  );
}

export function DailyGoal({
  minutesToday,
  target,
  streak,
  daysLeft,
}: {
  minutesToday: number;
  target: number;
  streak: number;
  daysLeft: number;
}) {
  const pct = target ? Math.min(100, Math.round((minutesToday / target) * 100)) : 0;
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Today</p>
        <p className="text-[10.5px] font-semibold text-muted">{daysLeft} days to boards</p>
      </div>
      <p className="mt-2 font-display text-2xl font-semibold leading-none text-ink">
        {minutesToday}
        <span className="text-[12px] font-medium text-muted"> / {target} min</span>
      </p>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-paper-deep">
        <div
          className={cn("h-full rounded-full transition-[width] duration-700", pct >= 100 ? "bg-brand" : "bg-ochre")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
        <Flame className={cn("h-3.5 w-3.5", streak > 0 ? "text-ochre" : "text-muted")} />
        {streak > 0 ? `${streak}-day streak` : "Start a streak today"}
      </p>
    </div>
  );
}

export function DiagnosticPrompt({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border border-ochre/30 bg-ochre-soft/60 p-4">
      <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ochre">
        <Compass className="h-3.5 w-3.5" /> Not measured yet
      </p>
      <p className="mt-1.5 font-display text-[17px] font-semibold leading-snug text-ink">
        You do not know your level. That is the first thing to fix.
      </p>
      {!compact && (
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-soft">
          Twenty minutes across every subject and every skill tells you exactly where the marks are, and writes your
          next two weeks.
        </p>
      )}
      <Link
        href="/diagnostic"
        className="mt-3 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[12.5px] font-bold text-paper transition hover:bg-brand-600"
      >
        Take the readiness check
      </Link>
    </div>
  );
}
