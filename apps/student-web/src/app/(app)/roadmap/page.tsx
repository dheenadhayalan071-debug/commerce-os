"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronRight,
  ClipboardList,
  Coffee,
  Compass,
  FileText,
  Flame,
  Layers,
  PenLine,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { useStudent, type StudyTask } from "@/lib/store";
import { latestDiagnostic } from "@/lib/diagnostic";
import { Reveal, ScrollProgress } from "@/components/motion";
import { CHAPTERS_BY_ID } from "@/content/chapters";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import {
  buildRoadmap,
  dayState,
  missedDayCount,
  missedMinutes,
  KIND_META,
  PHASE_META,
  type Phase,
  type PlannedTask,
  type RoadmapDay,
  type TaskKind,
} from "@/lib/roadmap";
import { Badge, Card, Modal, Progress } from "@/components/ui";
import { cn, daysBetween, shortDate, todayKey, weekday } from "@/lib/utils";

/* ------------------------------------------------------------------------- */

const KIND_ICON: Record<TaskKind, React.ComponentType<{ className?: string }>> = {
  learn: BookOpen,
  practice: PenLine,
  revise: RotateCcw,
  flashcards: Layers,
  mock: ClipboardList,
  pyq: FileText,
};

const KIND_TILE: Record<TaskKind, string> = {
  learn: "bg-brand-soft text-brand",
  practice: "bg-sky-soft text-sky",
  revise: "bg-ochre-soft text-ochre",
  flashcards: "bg-plum-soft text-plum",
  mock: "bg-rose-soft text-rose",
  pyq: "bg-paper-deep text-ink-soft",
};

interface Item {
  id: string | null;
  title: string;
  minutes: number;
  kind: TaskKind;
  subject: string;
  chapter_key: string;
  goal?: string;
  xp: number;
  done: boolean;
  task?: StudyTask;
}

type DayView = RoadmapDay & { stored: StudyTask[]; items: Item[] };

/* ------------------------------------------------------------------------- */

export default function RoadmapPage() {
  const router = useRouter();
  const {
    status,
    profile,
    tasks,
    stats,
    dueCards,
    streak,
    toggleTask,
    syncRoadmap,
    toast,
    exams,
  } = useStudent();

  const today = todayKey();
  const diagnostic = useMemo(() => latestDiagnostic(exams), [exams]);
  const examDate = profile?.exam_date ?? "2027-02-16";
  const dailyMinutes = profile?.daily_study_minutes ?? 180;
  const subjectCodes = useMemo(
    () => profile?.selected_subject_codes ?? ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"],
    [profile?.selected_subject_codes]
  );

  const debt = useMemo(() => missedMinutes(tasks), [tasks]);
  const missedDays = useMemo(() => missedDayCount(tasks), [tasks]);
  const daysLeft = Math.max(0, daysBetween(today, examDate));

  const plan = useMemo(
    () =>
      buildRoadmap({
        examDate,
        dailyMinutes,
        subjectCodes,
        stats,
        dueCards: dueCards.length,
        today,
        debt,
      }),
    [examDate, dailyMinutes, subjectCodes, stats, dueCards.length, today, debt]
  );

  const storedByDate = useMemo(() => {
    const map: Record<string, StudyTask[]> = {};
    for (const t of tasks) {
      if (!t.scheduled_date) continue;
      (map[t.scheduled_date] ??= []).push(t);
    }
    return map;
  }, [tasks]);

  const planMeta = useMemo(() => {
    const map = new Map<string, PlannedTask>();
    plan.forEach((d) => d.tasks.forEach((t) => map.set(`${d.date}|${t.chapter_key}|${t.task_type}`, t)));
    return map;
  }, [plan]);

  const days: DayView[] = useMemo(
    () =>
      plan.map((d) => {
        const stored = (storedByDate[d.date] ?? [])
          .slice()
          .sort((a, b) => (a.task_type ?? "").localeCompare(b.task_type ?? ""));
        const items: Item[] = stored.length
          ? stored.map((t) => {
              const meta = planMeta.get(`${d.date}|${t.chapter_key}|${t.task_type}`);
              return {
                id: String(t.id),
                title: t.title,
                minutes: t.planned_minutes,
                kind: (t.task_type as TaskKind) ?? "learn",
                subject: t.subject_code,
                chapter_key: t.chapter_key ?? "",
                goal: meta?.goal,
                xp: meta?.xp ?? Math.max(5, Math.round(t.planned_minutes / 2)),
                done: t.status === "completed",
                task: t,
              };
            })
          : d.tasks.map((t) => ({
              id: null,
              title: t.title,
              minutes: t.planned_minutes,
              kind: t.task_type,
              subject: t.subject_code,
              chapter_key: t.chapter_key,
              goal: t.goal,
              xp: t.xp,
              done: false,
            }));
        return { ...d, stored, items };
      }),
    [plan, storedByDate, planMeta]
  );

  const todayView = days.find((d) => d.date === today) ?? days[0];
  const [selected, setSelected] = useState<DayView | null>(null);
  const autoRan = useRef(false);

  /* --------------------------- automatic planning --------------------------- */

  const persist = async (mode: "initial" | "adapt" | "rebuild") => {
    const rows = buildRoadmap({
      examDate,
      dailyMinutes,
      subjectCodes,
      stats,
      dueCards: dueCards.length,
      today,
      debt: mode === "rebuild" ? 0 : debt,
    }).flatMap((d) =>
      d.tasks.map((t) => ({
        subject_code: t.subject_code,
        chapter_key: t.chapter_key,
        task_type: t.task_type,
        title: t.title,
        scheduled_date: t.scheduled_date,
        planned_minutes: t.planned_minutes,
      }))
    );
    const { written } = await syncRoadmap(rows);
    return written;
  };

  useEffect(() => {
    if (status !== "ready" || autoRan.current) return;
    const future = tasks.filter((t) => t.scheduled_date >= today);
    const plannedDays = new Set(future.map((t) => t.scheduled_date)).size;
    const syncKey = `artha.roadmap.built.${today}`;
    const adaptKey = `artha.roadmap.adapted.${today}`;

    if (plannedDays < 8) {
      autoRan.current = true;
      try {
        localStorage.setItem(syncKey, "1");
      } catch {}
      persist("initial").then((written) => {
        if (written) toast(`Roadmap built · ${written} checkpoints across ${daysLeft} days`);
      });
      return;
    }

    if (debt > 0 && !localStorage.getItem(adaptKey)) {
      autoRan.current = true;
      try {
        localStorage.setItem(adaptKey, "1");
      } catch {}
      persist("adapt").then((written) => {
        if (written) toast(`Plan rebalanced — ${debt} min of missed work spread over 3 days`, "info");
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, tasks, today, debt, daysLeft]);

  /* ------------------------------- derived -------------------------------- */

  const doneItems = days.flatMap((d) => d.items).filter((i) => i.done);
  const xpEarned = doneItems.reduce((s, i) => s + i.xp, 0);
  const totalItems = days.flatMap((d) => d.items).length;
  const week = days.slice(0, 7);
  const weekDone = week.filter((d) => d.items.length > 0 && d.items.every((i) => i.done)).length;
  const phases = useMemo(() => {
    const order: Phase[] = ["foundation", "consolidation", "peak", "final"];
    return order
      .map((phase) => {
        const list = days.filter((d) => d.phase === phase);
        const items = list.flatMap((d) => d.items);
        return { phase, days: list.length, total: items.length, done: items.filter((i) => i.done).length };
      })
      .filter((p) => p.days > 0);
  }, [days]);

  const openTeach = (chapterId: string, title: string) => {
    try {
      sessionStorage.setItem(
        "artha.tutor.seed",
        JSON.stringify({
          chapterId,
          prompt: `Teach me "${title}" to CBSE board standard. Use this order: (1) a real-life example an Indian student recognises, (2) the board definition, (3) the three value points examiners actually reward, (4) one fully solved example with the working note, (5) the two mistakes that cost marks. End with three self-check questions and their answers hidden below a horizontal rule.`,
        })
      );
    } catch {}
    router.push("/tutor");
  };

  const toggle = async (item: Item) => {
    if (!item.task) {
      toast("Building this day's checkpoints — try again in a second", "info");
      return;
    }
    await toggleTask(item.task);
  };

  const todayDone = todayView?.items.filter((i) => i.done).length ?? 0;
  const todayTotal = todayView?.items.length ?? 0;
  const todayMinutes = todayView?.items.reduce((s, i) => s + i.minutes, 0) ?? 0;

  /* --------------------------------- ui ---------------------------------- */

  return (
    <div className="mx-auto max-w-3xl pb-10">
      <ScrollProgress offset="below-header" />
      {/* header */}
      <Reveal>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Board roadmap</p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">
            {daysLeft > 0 ? `${daysLeft} days to ${shortDate(examDate)}` : "Exam window"}
          </h1>
          <p className="mt-1 max-w-md text-[13px] leading-relaxed text-muted">
            One checkpoint a day. Miss a day and the plan bends — it never piles up on you.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-ochre/25 bg-ochre-soft px-2.5 py-1.5 text-[11px] font-semibold text-ochre">
            <Flame className="h-3.5 w-3.5" /> {streak}d streak
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft">
            <Zap className="h-3.5 w-3.5 text-ochre" /> {xpEarned} XP
          </span>
        </div>
      </div>
      </Reveal>

      {/* This is the home screen now, so it has to be honest about what it is built on. */}
      {!diagnostic && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ochre/30 bg-ochre-soft/70 px-4 py-3">
          <Compass className="h-4 w-4 shrink-0 text-ochre" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-soft">
            This plan follows the syllabus, not your gaps. A 20-minute check reorders it around the marks you actually
            miss.
          </p>
          <Link href="/diagnostic" className="btn-primary !py-2 text-xs">
            Take the check
          </Link>
        </div>
      )}

      {/* missed-day banner */}
      {missedDays > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ochre/30 bg-ochre-soft/70 px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-ochre" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-ink">
              {missedDays} {missedDays === 1 ? "day" : "days"} slipped · {debt} min outstanding
            </p>
            <p className="text-[11px] leading-relaxed text-muted">
              Already redistributed into the next three days, capped at +35% a day. Nothing is owed forever.
            </p>
          </div>
          <button
            onClick={async () => {
              const written = await persist("adapt");
              if (written) toast("Rebalanced around your real week", "success");
            }}
            className="btn-secondary !py-1.5 text-[11px]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Rebalance
          </button>
        </div>
      )}

      {/* today card */}
      {todayView && (
        <Card className="mt-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line-soft bg-paper/60 px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-paper">
              <Play className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Today · {weekday(today)} {shortDate(today)}</p>
              <p className="text-[13px] font-semibold text-ink">
                {todayDone}/{todayTotal} done · {todayMinutes} min planned
                {todayView.carried > 0 && <span className="text-ochre"> · +{todayView.carried} caught up</span>}
              </p>
            </div>
            <button onClick={() => setSelected(todayView)} className="btn-primary !py-1.5 text-[11px]">
              Open checklist <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2 px-4 py-3">
            {todayView.items.length === 0 && <p className="text-[12px] text-muted">Rest day — nothing scheduled. Enjoy it.</p>}
            {todayView.items.map((item) => (
              <TaskRow key={item.id ?? `${item.kind}-${item.chapter_key}`} item={item} onToggle={() => toggle(item)} onTeach={openTeach} compact />
            ))}
          </div>
          <div className="px-4 pb-4">
            <Progress value={todayTotal ? Math.round((todayDone / todayTotal) * 100) : 0} />
          </div>
        </Card>
      )}

      {/* phase rail */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {phases.map((p) => {
          const meta = PHASE_META[p.phase];
          const pctDone = p.total ? Math.round((p.done / p.total) * 100) : 0;
          return (
            <div key={p.phase} className="rounded-xl border border-line bg-surface px-3 py-2.5">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">{meta.short} · {p.days}d</p>
              <p className="mt-0.5 text-[12px] font-semibold text-ink">{meta.label}</p>
              <div className="mt-1.5"><Progress value={pctDone} /></div>
              <p className="mt-1 text-[9.5px] text-muted">{p.done}/{p.total} tasks</p>
            </div>
          );
        })}
      </div>

      {/* weekly quest */}
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
        <div className="flex gap-1.5">
          {week.map((d) => {
            const done = d.items.length > 0 && d.items.every((i) => i.done);
            const isToday = d.date === today;
            return (
              <span
                key={d.date}
                title={`${weekday(d.date)} ${shortDate(d.date)}`}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold",
                  done ? "border-brand bg-brand text-paper" : isToday ? "border-ochre bg-ochre-soft text-ochre" : "border-line text-muted"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : weekday(d.date).slice(0, 1)}
              </span>
            );
          })}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-ink">Weekly quest · {weekDone}/7 days cleared</p>
          <p className="text-[10.5px] text-muted">Clear five days this week to keep the streak honest.</p>
        </div>
        <Badge tone={weekDone >= 5 ? "brand" : "muted"} dot>{weekDone >= 5 ? "Quest complete" : `${5 - weekDone} to go`}</Badge>
      </div>

      {/* path */}
      <div className="relative mt-8">
        <div className="pointer-events-none absolute left-1/2 top-0 h-full -translate-x-1/2 border-l-2 border-dashed border-line" aria-hidden />

        {days.map((day, index) => {
          const state = dayState(day, day.stored, today);
          const offset = [0, 34, 0, -34][index % 4];
          const done = day.items.filter((i) => i.done).length;
          const total = day.items.length;
          const isNewWeek = index === 0 || day.week !== days[index - 1].week;

          return (
            <div key={day.date}>
              {isNewWeek && (
                <div className="relative z-10 mb-2 mt-6 flex items-center justify-center">
                  <span className="rounded-full border border-line bg-surface px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Week {day.week} · {PHASE_META[day.phase].label}
                  </span>
                </div>
              )}

              <div className="relative flex h-[104px] items-start justify-center pt-2">
                <div className="relative flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
                  <button
                    onClick={() => setSelected(day)}
                    aria-label={`${weekday(day.date)} ${shortDate(day.date)} — ${state}${
                      total > 1 ? `, ${done}/${total} done` : ""
                    }`}
                    className={cn(
                      "relative flex h-14 w-14 items-center justify-center rounded-full border-[3px] transition-all duration-200 hover:scale-105 active:scale-95",
                      state === "done" && "border-brand bg-brand text-paper shadow-[0_6px_18px_-8px_rgba(11,93,70,0.9)]",
                      state === "today" && "border-ochre bg-ochre-soft text-ochre shadow-[0_0_0_6px_rgba(169,104,31,0.14)]",
                      state === "partial" && "border-brand/60 bg-brand-soft text-brand",
                      state === "missed" && "border-rose/40 bg-rose-soft text-rose",
                      state === "upcoming" && "border-line bg-paper-deep text-ink-soft",
                      state === "rest" && "border-dashed border-line bg-surface text-muted"
                    )}
                  >
                    {state === "done" ? (
                      <Check className="h-5 w-5" />
                    ) : state === "missed" ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : state === "rest" ? (
                      <Coffee className="h-4 w-4" />
                    ) : state === "today" ? (
                      <Play className="h-5 w-5" />
                    ) : state === "upcoming" && day.items[0] ? (
                      (() => {
                        const Icon = KIND_ICON[day.items[0].kind] ?? BookOpen;
                        return <Icon className="h-5 w-5" />;
                      })()
                    ) : (
                      <span className="font-display text-[15px] font-semibold">{done}</span>
                    )}
                    {total > 1 && state !== "done" && (
                      <span className="absolute -bottom-1.5 rounded-full border border-line bg-surface px-1.5 text-[9px] font-bold text-muted">
                        {done}/{total}
                      </span>
                    )}
                  </button>
                  <span className={cn("mt-2 text-[9.5px] font-semibold uppercase tracking-wider", state === "today" ? "text-ochre" : "text-muted")}>
                    {state === "today" ? "Today" : `${weekday(day.date)} ${shortDate(day.date)}`}
                  </span>
                  {day.milestone && (
                    <span className="absolute left-[calc(100%+8px)] top-1 w-24 text-[9px] font-semibold uppercase tracking-wide text-brand">
                      {day.milestone}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* adaptation rules */}
      <Card className="mt-6 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">How this plan bends</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Deterministic rules, not vibes. Every day is rebuilt from your actual progress when you open the app.
            </p>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 text-[11.5px] leading-relaxed text-ink-soft">
          <li><strong>1.</strong> Missed minutes move into the next three days, capped at +35% of your daily budget — the backlog shrinks instead of snowballing.</li>
          <li><strong>2.</strong> Weak chapters (board marks × low mastery) are scheduled first; practice and recall follow within a day or two.</li>
          <li><strong>3.</strong> The last 21 days contain no new chapters. The last 7 are papers, PYQs and formula sheets only.</li>
          <li><strong>4.</strong> Change your exam date, daily minutes or subjects in <Link href="/settings" className="font-semibold text-brand underline decoration-brand/30">Settings</Link> and the whole path re-plans.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={async () => {
              const written = await persist("adapt");
              if (written) toast("Rebalanced around missed days", "success");
            }}
            className="btn-secondary !py-2 text-[11px]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Rebalance missed work
          </button>
          <button
            onClick={async () => {
              if (!confirm("Rebuild the whole roadmap from today? Completed days are kept.")) return;
              const written = await persist("rebuild");
              if (written) toast("Fresh roadmap built from today", "success");
            }}
            className="btn-ghost !py-2 text-[11px]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Rebuild plan
          </button>
          <span className="ml-auto self-center text-[10px] text-muted">
            {doneItems.length}/{totalItems} checkpoints · {xpEarned} XP earned
          </span>
        </div>
      </Card>

      {/* day modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        wide
        title={selected ? `${weekday(selected.date)} ${shortDate(selected.date)}` : ""}
        description={
          selected
            ? `${PHASE_META[selected.phase].label} · ${selected.items.filter((i) => i.done).length}/${selected.items.length} done · ${selected.items.reduce((s, i) => s + i.minutes, 0)} min${selected.carried ? ` · +${selected.carried} caught up` : ""}`
            : undefined
        }
        footer={
          selected ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-muted">{selected.note ?? PHASE_META[selected.phase].blurb}</span>
              <button onClick={() => setSelected(null)} className="btn-secondary !py-1.5 text-[11px]">Done</button>
            </div>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-2">
            {selected.items.length === 0 && (
              <p className="rounded-xl bg-paper px-3 py-4 text-center text-[12px] text-muted">Nothing scheduled — a real rest day.</p>
            )}
            {selected.items.map((item) => (
              <TaskRow key={item.id ?? `${item.kind}-${item.chapter_key}`} item={item} onToggle={() => toggle(item)} onTeach={openTeach} />
            ))}
            {selected.items.some((i) => !i.done) && selected.date < today && (
              <p className="rounded-xl border border-ochre/25 bg-ochre-soft/60 px-3 py-2 text-[10.5px] leading-relaxed text-ink-soft">
                This day already slipped — its minutes were re-spread into the next three days. You can still clear it for the streak.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function TaskRow({
  item,
  onToggle,
  onTeach,
  compact,
}: {
  item: Item;
  onToggle: () => void;
  onTeach: (chapterId: string, title: string) => void;
  compact?: boolean;
}) {
  const Icon = KIND_ICON[item.kind] ?? BookOpen;
  const subject = SUBJECT_BY_CODE[item.subject]?.short ?? (item.subject === "ALL" || item.subject === "MIX" ? "Mixed" : item.subject);
  const chapter = item.chapter_key ? CHAPTERS_BY_ID[item.chapter_key] : null;

  return (
    <div
      className={cn(
        "rounded-2xl border transition",
        item.done ? "border-line-soft bg-paper/60" : "border-line bg-surface hover:border-brand/40"
      )}
    >
      <button onClick={onToggle} className="flex w-full items-start gap-3 px-3 py-2.5 text-left">
        <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", item.done ? "bg-paper-deep text-muted" : KIND_TILE[item.kind])}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[12.5px] font-semibold leading-snug", item.done ? "text-muted line-through" : "text-ink")}>
            {item.title}
          </span>
          {!compact && item.goal && (
            <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{item.goal}</span>
          )}
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[9.5px] font-semibold uppercase tracking-wider text-muted">
            <span>{KIND_META[item.kind]?.label ?? item.kind}</span>
            <span aria-hidden>·</span>
            <span>{subject}</span>
            <span aria-hidden>·</span>
            <span>{item.minutes} min</span>
            <span aria-hidden>·</span>
            <span className="text-ochre">+{item.xp} XP</span>
          </span>
        </span>
        <span
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition",
            item.done ? "border-brand bg-brand text-paper" : "border-line text-transparent"
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      </button>
      {item.kind === "learn" && chapter && !item.done && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft px-3 py-2">
          <Link href={`/learn/${chapter.subject.toLowerCase()}/${chapter.id}`} className="text-[10.5px] font-semibold text-brand hover:underline">
            Open lesson
          </Link>
          <span className="text-muted" aria-hidden>·</span>
          <button
            onClick={() => onTeach(chapter.id, chapter.title)}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-ink-soft hover:text-brand"
          >
            <Sparkles className="h-3 w-3" /> Teach me this chapter
          </button>
        </div>
      )}
    </div>
  );
}
