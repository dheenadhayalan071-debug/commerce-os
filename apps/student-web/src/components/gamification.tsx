"use client";

import Link from "next/link";
import { BookOpen, Check, Clock, Compass, Flame, ShieldCheck, Sparkles, Target, Trophy } from "lucide-react";
import { LEVELS, type BadgeDefinition, type LevelState } from "@/lib/gamification";
import { CHEST_XP, type Quest, type QuestChest, type RecordRow, type StreakDay, type WeekCompare } from "@/lib/progress";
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

/* --------------------------- daily quests and streak --------------------------- */

function Meter({ have, need, done }: { have: number; need: number; done: boolean }) {
  const pct = need ? Math.min(100, Math.round((have / need) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={need}
      aria-valuenow={Math.min(have, need)}
      aria-label={`${Math.min(have, need)} of ${need}`}
      className="h-1.5 w-full overflow-hidden rounded-full bg-paper-deep"
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", done ? "bg-brand" : "bg-ochre")} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function QuestBoard({ quests, chest }: { quests: Quest[]; chest: QuestChest }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">Today&apos;s quests</p>
        <p className="text-[10.5px] font-semibold text-muted">
          {chest.done}/{chest.total} done
        </p>
      </div>

      <ul className="mt-3 space-y-2.5">
        {quests.map((quest) => (
          <li key={quest.id} className={cn("rounded-xl border p-3", quest.done ? "border-brand/30 bg-brand-soft/40" : "border-line bg-paper/50")}>
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                  quest.done ? "border-brand bg-brand text-paper" : "border-line bg-surface text-transparent"
                )}
                aria-hidden="true"
              >
                <Check className="h-3 w-3" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={cn("text-[12.5px] font-semibold", quest.done ? "text-brand" : "text-ink")}>{quest.label}</p>
                  <span className="shrink-0 rounded-full bg-paper-deep px-1.5 py-0.5 text-[9.5px] font-bold text-ink-soft">+{quest.xp} XP</span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{quest.detail}</p>
                <div className="mt-2">
                  <Meter have={quest.have} need={quest.need} done={quest.done} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div
        className={cn(
          "mt-3 flex items-center justify-between gap-2 rounded-xl border px-3 py-2",
          chest.unlocked ? "border-brand/30 bg-brand-soft/50" : "border-dashed border-line bg-paper/40"
        )}
      >
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
          <Trophy className={cn("h-3.5 w-3.5", chest.unlocked ? "text-brand" : "text-muted")} />
          {chest.unlocked ? `Chest open · +${chest.xp} XP` : `Clear all three for +${CHEST_XP} XP`}
        </p>
        <span className="text-[10.5px] font-semibold text-muted">Midnight reset</span>
      </div>
    </div>
  );
}

export function StreakStrip({ days, streak, milestone }: { days: StreakDay[]; streak: number; milestone: { target: number; remaining: number } | null }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">Streak</p>
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
          <Flame className={cn("h-3.5 w-3.5", streak > 0 ? "text-ochre" : "text-muted")} />
          {streak} {streak === 1 ? "day" : "days"}
        </p>
      </div>

      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map((day) => (
          <li key={day.date} className="text-center">
            <span
              className={cn(
                "mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-[10.5px] font-bold",
                day.state === "done" && "border-brand bg-brand text-paper",
                day.state === "today" && "border-dashed border-ochre bg-ochre-soft text-ochre",
                day.state === "missed" && "border-line bg-paper text-muted"
              )}
              title={day.date}
            >
              {day.state === "done" ? <Check className="h-3.5 w-3.5" /> : day.label}
            </span>
            <span className="sr-only">{day.state === "done" ? "studied" : day.state === "today" ? "today, not yet" : "rest day"}</span>
          </li>
        ))}
      </ol>

      <p className="mt-2.5 text-[10.5px] leading-relaxed text-muted">
        {milestone
          ? `${milestone.remaining} more ${milestone.remaining === 1 ? "day" : "days"} to a ${milestone.target}-day run.`
          : "Every milestone cleared. This is the habit now."}
      </p>
    </div>
  );
}

export function LevelLadder({ level }: { level: LevelState }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">Level</p>
        <p className="text-[10.5px] font-semibold text-muted">{level.xp.toLocaleString("en-IN")} XP</p>
      </div>
      <p className="mt-1 font-display text-[17px] font-semibold leading-snug text-ink">{level.name}</p>
      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
        {level.nextName ? `${level.toNext.toLocaleString("en-IN")} XP to ${level.nextName}` : "Top level reached"}
      </p>

      <ol className="mt-3 space-y-1.5">
        {LEVELS.map((row, i) => {
          const reached = level.xp >= row.min;
          const current = i === level.index;
          return (
            <li key={row.name} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold",
                  reached ? "border-brand bg-brand text-paper" : "border-line bg-paper text-muted"
                )}
                aria-hidden="true"
              >
                {reached ? <Check className="h-2.5 w-2.5" /> : i + 1}
              </span>
              <span className={cn("min-w-0 flex-1 truncate text-[11.5px]", current ? "font-semibold text-ink" : reached ? "text-ink-soft" : "text-muted")}>
                {row.name}
              </span>
              <span className="shrink-0 text-[10px] text-muted">{row.min.toLocaleString("en-IN")}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function RecordList({ rows }: { rows: RecordRow[] }) {
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-paper/50 p-4">
        <p className="eyebrow">Personal bests</p>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
          Your first logged session sets the benchmark. Nothing here is invented — it is your own history.
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="eyebrow">Personal bests</p>
      <dl className="mt-2.5 grid grid-cols-2 gap-2.5">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl border border-line bg-paper/50 p-2.5">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{row.label}</dt>
            <dd className="mt-0.5 font-display text-[17px] font-semibold leading-none text-ink">{row.value}</dd>
            <p className="mt-1 text-[10px] text-muted">{row.hint}</p>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function LeagueCard({ compare }: { compare: WeekCompare }) {
  const up = (compare.deltaPct ?? 0) > 0;
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">This week</p>
        {compare.deltaPct !== null && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold",
              up ? "bg-brand-soft text-brand" : compare.deltaPct < 0 ? "bg-rose-soft text-rose" : "bg-paper-deep text-muted"
            )}
          >
            {up ? "+" : ""}
            {compare.deltaPct}%
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end gap-3">
        <p className="font-display text-2xl font-semibold leading-none text-ink">{compare.thisWeek}</p>
        <p className="text-[11px] text-muted">min this week · {compare.lastWeek} last week</p>
      </div>
      <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{compare.verdict}</p>
    </div>
  );
}

export function BadgeGrid({ badges }: { badges: BadgeDefinition[] }) {
  const earned = badges.filter((b) => b.earned).length;
  return (
    <details className="group rounded-2xl border border-line bg-surface p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
        <span className="eyebrow">All badges</span>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted">
          {earned}/{badges.length}
          <span className="transition-transform group-open:rotate-90" aria-hidden="true">
            ›
          </span>
        </span>
      </summary>

      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className={cn(
              "rounded-xl border p-2.5",
              badge.earned ? "border-brand/30 bg-brand-soft/40" : "border-line bg-paper/50"
            )}
          >
            <div className="flex items-start gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  badge.earned ? "bg-brand text-paper" : "bg-paper-deep text-muted"
                )}
                aria-hidden="true"
              >
                {BADGE_ICON[badge.icon]}
              </span>
              <div className="min-w-0">
                <p className={cn("truncate text-[11.5px] font-semibold", badge.earned ? "text-brand" : "text-ink")}>{badge.label}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted">{badge.earned ? "Earned" : badge.remaining}</p>
              </div>
            </div>
            {!badge.earned && (
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full rounded-full bg-ochre" style={{ width: `${badge.progress}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
