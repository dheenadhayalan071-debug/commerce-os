"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  Flame,
  Route,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { lessonFor } from "@/content/lessons";
import { nextBestChapter, predictedBand, weakChapters, overallCoverage } from "@/lib/analytics";
import { latestDiagnostic, mocksOnly } from "@/lib/diagnostic";
import { buildJourney, journeyProgress } from "@/lib/journey";
import { computeBadges, computeXp, coachingLine, levelState } from "@/lib/gamification";
import {
  dailyQuests,
  nextStreakMilestone,
  personalRecords,
  questChest,
  streakStrip,
  weekCompare,
} from "@/lib/progress";
import { JourneyPath } from "@/components/journey";
import { BadgeGrid, BadgeShelf, DailyGoal, DiagnosticPrompt, LeagueCard, LevelLadder, QuestBoard, RecordList, StreakStrip, XpBar } from "@/components/gamification";
import { BarChart, CHART_COLORS, SubjectBars } from "@/components/charts";
import { Confetti, CountUp, DrawRing, Reveal, Tilt } from "@/components/motion";
import { Badge, Card, Progress, Ring, SectionHeader, Skeleton, Stat } from "@/components/ui";

import { cn, daysBetween, formatMinutes, greeting, shortDate, todayKey } from "@/lib/utils";

const Markdown = dynamic(() => import("@/components/markdown"), {
  ssr: false,
  loading: () => <div className="h-24 animate-pulse rounded-xl bg-paper-deep/60" aria-hidden="true" />,
});

export default function DashboardPage() {
  const router = useRouter();
  const {
    status,
    profile,
    subjects,
    stats,
    readinessScore,
    perSubject,
    streak,
    minutesToday,
    dueCards,
    weekly,
    tasks,
    toggleTask,
    attempts,
    exams,
    notes,
    lessonState,
    sessions,
    cards,
    toast,
  } = useStudent();

  const [briefing, setBriefing] = useState<string | null>(null);
  const [briefingBusy, setBriefingBusy] = useState(true);

  const daysLeft = Math.max(0, daysBetween(new Date(), profile?.exam_date ?? "2027-02-16"));
  const nextBest = useMemo(() => nextBestChapter(stats, subjects), [stats, subjects]);
  const coverage = overallCoverage(stats);
  const weak = useMemo(() => weakChapters(stats, 4), [stats]);
  const todayTasks = tasks.filter((t) => t.scheduled_date === todayKey());
  const pendingToday = todayTasks.filter((t) => t.status !== "completed");
  const doneToday = todayTasks.filter((t) => t.status === "completed");
  const totalAccuracy = attempts.length
    ? Math.round((attempts.filter((a) => a.is_correct).length / attempts.length) * 100)
    : 0;
  const selectedSubjects = perSubject.filter((p) => subjects.includes(p.code));

  const chartData = weekly.map((d) => ({ label: shortDate(d.date), value: d.minutes }));

  const mocks = useMemo(() => mocksOnly(exams), [exams]);
  const diagnostic = useMemo(() => latestDiagnostic(exams), [exams]);

  const xp = useMemo(
    () =>
      computeXp({
        attempts,
        sessions,
        completedLessons: Object.values(lessonState).filter((l) => l.completed).length,
        reviewedCards: Object.values(cards).filter((c) => c.reps > 0).length,
        exams: mocks.length,
      }),
    [attempts, sessions, lessonState, cards, mocks.length]
  );
  const level = useMemo(() => levelState(xp), [xp]);

  const activeDays = useMemo(() => {
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const days = new Set<string>();
    for (const row of [...sessions, ...attempts]) {
      if (new Date(row.created_at).getTime() >= cutoff) days.add(row.created_at.slice(0, 10));
    }
    return days.size;
  }, [sessions, attempts]);

  const badges = useMemo(
    () =>
      computeBadges({
        attempts: attempts.length,
        correct: attempts.filter((a) => a.is_correct).length,
        streak,
        coveragePct: coverage.pct,
        diagnosticTaken: Boolean(diagnostic),
        exams: mocks.length,
        activeDays,
        minutes: sessions.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0),
      }),
    [attempts, streak, coverage.pct, diagnostic, mocks.length, activeDays, sessions]
  );

  const [tab, setTab] = useState<"today" | "path" | "progress" | "subjects">("today");
  const [confetti, setConfetti] = useState<number | null>(null);

  const needsSetup = Boolean(profile && !profile.onboarding_completed);
  const units = useMemo(() => buildJourney(stats, subjects, { perUnit: 4, maxUnits: 3 }), [stats, subjects]);
  const path = useMemo(() => journeyProgress(units), [units]);
  const coachLine = coachingLine({
    hour: new Date().getHours(),
    streak,
    minutesToday,
    target: profile?.daily_study_minutes ?? 180,
    hasPlan: tasks.length > 0,
  });

  useEffect(() => {
    let cancelled = false;
    const payload = {
      name: profile?.full_name?.split(" ")[0] ?? "Student",
      daysToExam: daysLeft,
      readiness: readinessScore,
      streak,
      minutesToday,
      dailyTarget: profile?.daily_study_minutes ?? 180,
      dueCards: dueCards.length,
      weak: weak.map((w) => `${SUBJECT_BY_CODE[w.chapter.subject].short}: ${w.chapter.title} (${w.accuracy}%)`),
      subjects: perSubject.filter((p) => subjects.includes(p.code)).map((p) => `${SUBJECT_BY_CODE[p.code].short} ${p.score}/100`),
    };
    const cacheKey = `artha.briefing.${todayKey()}.${readinessScore}.${dueCards.length}`;
    const cached = typeof window !== "undefined" ? window.sessionStorage.getItem(cacheKey) : null;
    if (cached) {
      setBriefing(cached);
      setBriefingBusy(false);
      return;
    }
    setBriefingBusy(true);
    fetch("/api/briefing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setBriefing(d.briefing ?? null);
        if (d.briefing) window.sessionStorage.setItem(cacheKey, d.briefing);
      })
      .catch(() => !cancelled && setBriefing(null))
      .finally(() => !cancelled && setBriefingBusy(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readinessScore, dueCards.length, daysLeft, minutesToday]);

  const today = todayKey();
  const attemptsToday = attempts.filter((a) => (a.created_at ?? "").slice(0, 10) === today);
  const quests = useMemo(
    () =>
      dailyQuests({
        minutes: minutesToday,
        questions: attemptsToday.length,
        correct: attemptsToday.filter((a) => a.is_correct).length,
        cards: Object.values(cards).filter((c) => (c.lastReviewedAt ?? "").slice(0, 10) === today).length,
        chapters: Object.values(stats).filter((st) => st.completed && (st.lastAttempt ?? "").slice(0, 10) === today).length,
        papers: exams.filter((e) => (e.submitted_at ?? e.started_at ?? "").slice(0, 10) === today).length,
        date: today,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [minutesToday, attempts, cards, stats, exams, today]
  );
  const chest = useMemo(() => questChest(quests), [quests]);
  const activeDates = useMemo(() => {
    const set = new Set<string>();
    for (const row of [...sessions, ...attempts]) set.add(row.created_at.slice(0, 10));
    return [...set];
  }, [sessions, attempts]);
  const strip = useMemo(() => streakStrip(activeDates, today, 7), [activeDates, today]);
  const milestone = useMemo(() => nextStreakMilestone(streak), [streak]);
  const records = useMemo(
    () => personalRecords({ sessions, attempts, exams: mocks }),
    [sessions, attempts, mocks]
  );
  const compare = useMemo(() => weekCompare(weekly), [weekly]);

  useEffect(() => {
    if (status !== "ready") return;
    const key = "artha.level.seen";
    const stored = window.localStorage.getItem(key);
    if (stored !== null && level.index > Number(stored)) {
      toast(`Level up — ${level.name}. ${level.blurb}`);
    }
    window.localStorage.setItem(key, String(level.index));
  }, [status, level.index, level.name, level.blurb, toast]);

  useEffect(() => {
    if (!chest.unlocked) return;
    const key = `artha.chest.${todayKey()}`;
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
    setConfetti(Date.now());
  }, [chest.unlocked]);

  const nextLesson = nextBest ? lessonFor(nextBest.id) : null;
  const nextHref = nextBest ? `/learn/${nextBest.subject.toLowerCase()}/${nextBest.id}` : "/learn";
  const predicted = readinessScore ? predictedBand(readinessScore, subjects[0] ?? "ACC") : null;

  return (
    <div className="space-y-5">
      {/* ------------------------------- hero row ------------------------------- */}
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Reveal y={14} blur={4}>
        <Card className="relative overflow-hidden border-brand/15 bg-gradient-to-br from-[#0c2a22] via-[#0b3d2f] to-[#0b5d46] p-5 text-paper sm:p-7">
          <div className="paper-grain absolute inset-0 opacity-[0.12]" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald-100/80">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1">
                <Flame className="h-3 w-3 text-amber-300" /> {streak > 0 ? `${streak}-day streak` : "Start a streak"}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">{daysLeft} days to boards</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">
                {minutesToday > 0 ? `${formatMinutes(minutesToday)} today` : "No minutes yet today"}
              </span>
            </div>

            <h1 className="mt-3 font-display text-[23px] font-semibold leading-tight tracking-tight sm:mt-4 sm:text-[32px]">
              {greeting()}, {profile?.full_name?.split(" ")[0] ?? "Student"}.
            </h1>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-emerald-50/80">
              {pendingToday.length > 0
                ? `${pendingToday.length} blocks left in today's plan. Start with the one that moves your readiness the most.`
                : "Your day is clear. The highest-leverage move is one focused block on your weakest high-weightage chapter."}
            </p>

            {(!diagnostic || needsSetup) && (
              <Link
                href={needsSetup ? "/onboarding" : "/diagnostic"}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-300/15 px-3.5 py-2 text-[12px] font-semibold text-amber-50 transition hover:bg-amber-300/25"
              >
                <Target className="h-3.5 w-3.5" />
                {needsSetup ? "First move: set up your plan (2 min)" : "First move: find your level (20 min)"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}

            {nextBest && (
              <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/90">
                  <Sparkles className="h-3 w-3" /> Next best action
                </div>
                <p className="mt-1.5 font-display text-lg font-semibold leading-snug">{nextBest.title}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold">
                    {SUBJECT_BY_CODE[nextBest.subject].name}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold">~{nextBest.minutes} min</span>
                  <span className="rounded-full bg-amber-300/20 px-2.5 py-1 text-[10.5px] font-semibold text-amber-100">
                    {nextBest.marks} marks · high return
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={nextHref} className="inline-flex items-center gap-1.5 rounded-xl bg-paper px-3.5 py-2 text-[12px] font-bold text-brand transition hover:bg-white">
                    {nextLesson ? "Open lesson" : "Open chapter"} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    onClick={() => {
                      sessionStorage.setItem("artha.tutor.seed", JSON.stringify({ chapterId: nextBest.id, prompt: `Teach me ${nextBest.title} for the CBSE board exam, with the key formats and one worked example.` }));
                      router.push("/tutor");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3.5 py-2 text-[12px] font-semibold text-paper transition hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Ask AI tutor
                  </button>
                </div>
              </div>
            )}
          </div>
        </Card>
        </Reveal>

        <Reveal y={14} blur={4} delay={0.08}>
        <Card className="flex flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Board readiness</p>
              <p className="mt-1 text-[12px] text-muted">Mastery · coverage · retention</p>
            </div>
            <Badge tone={readinessScore >= 70 ? "brand" : readinessScore >= 40 ? "ochre" : "rose"} dot>
              {readinessScore >= 70 ? "On track" : readinessScore >= 40 ? "Building" : "Early days"}
            </Badge>
          </div>

          <div className="my-4 flex items-center gap-5">
            <DrawRing value={readinessScore} size={116} stroke={11}>
              <span className="text-center">
                <span className="block font-display text-2xl font-semibold leading-none text-ink">{readinessScore}</span>
                <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">readiness</span>
              </span>
            </DrawRing>
            <div className="space-y-2.5 text-[12px]">
              <div>
                <p className="text-muted">Chapters complete</p>
                <p className="font-semibold text-ink">
                  {coverage.done} <span className="font-normal text-muted">/ {coverage.total}</span>
                </p>
              </div>
              <div>
                <p className="text-muted">Practice accuracy</p>
                <p className="font-semibold text-ink">{totalAccuracy}%</p>
              </div>
              <div>
                <p className="text-muted">Cards due</p>
                <p className="font-semibold text-ink">{dueCards.length}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-paper/70 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">Projected board band</p>
            <p className="mt-1 font-display text-lg font-semibold text-ink">
              {predicted ? `${predicted.band} / ${predicted.max}` : "Not enough evidence yet"}
            </p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              {readinessScore < 25 ? (
                <Link href="/diagnostic" className="inline-flex min-h-6 items-center font-semibold text-brand hover:underline">
                  Take the readiness check to calibrate this
                </Link>
              ) : (
                "Recalculated after every practice set."
              )}
            </p>
          </div>
        </Card>
        </Reveal>
      </div>

      {/* -------------------------------- tab bar -------------------------------- */}
      <div role="tablist" aria-label="Dashboard sections" className="grid grid-cols-4 gap-1.5 rounded-2xl border border-line bg-surface p-1.5">
        {(
          [
            ["today", "Today"],
            ["path", "Path"],
            ["progress", "Progress"],
            ["subjects", "Subjects"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={tab === id ? `panel-${id}` : undefined}
            onClick={() => setTab(id)}
            className={cn(
              "min-h-10 truncate rounded-xl px-2 py-1.5 text-[12px] font-semibold transition",
              tab === id ? "bg-brand text-paper shadow-sm" : "text-ink-soft hover:bg-paper-deep/60"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "today" && (
        <div role="tabpanel" id="panel-today" aria-labelledby="tab-today" className="space-y-5">
      {/* ------------------------------- stat tiles ------------------------------- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Today" value={formatMinutes(minutesToday)} sub={`Target ${formatMinutes(profile?.daily_study_minutes ?? 180)}`} icon={<Clock className="h-3.5 w-3.5" />} tone="brand" />
        <Stat label="Streak" value={`${streak} days`} sub={streak >= 7 ? "Habit locked in" : "Two days makes a habit"} icon={<Flame className="h-3.5 w-3.5" />} tone="ochre" />
        <Stat label="Questions solved" value={attempts.length} sub={`${totalAccuracy}% accuracy`} icon={<Target className="h-3.5 w-3.5" />} tone="sky" />
        <Stat label="Revision due" value={dueCards.length} sub={dueCards.length ? "Clear before midnight" : "All caught up"} icon={<Brain className="h-3.5 w-3.5" />} tone="plum" />
      </div>

      {/* ------------------------------ mission + AI ------------------------------ */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card className="overflow-hidden p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Today · {shortDate(todayKey())}</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-ink">Your study plan</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/roadmap" className="btn-secondary !px-3 !py-2 text-[11.5px]">
                <Route className="h-3.5 w-3.5" /> Roadmap
              </Link>
              <Link href="/planner" className="btn-ghost !px-2 !py-2 text-[11.5px]">
                Week <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <Progress value={todayTasks.length ? (doneToday.length / todayTasks.length) * 100 : 0} className="flex-1" />
            <span className="text-[11px] font-semibold text-muted">
              {doneToday.length}/{todayTasks.length || 0}
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {todayTasks.length === 0 && (
              <div className="rounded-xl border border-dashed border-line bg-paper/60 p-5 text-center">
                <p className="text-[13px] font-semibold text-ink">No tasks scheduled for today</p>
                <p className="mt-1 text-[11.5px] text-muted">Your day-by-day roadmap adapts to weak chapters and the days you actually have left.</p>
                <Link href="/roadmap" className="btn-primary mt-3 !py-2 text-xs">
                  <Zap className="h-3.5 w-3.5" /> Build my roadmap
                </Link>
              </div>
            )}

            {[...pendingToday, ...doneToday].slice(0, 5).map((task) => {
              const sub = SUBJECT_BY_CODE[task.subject_code as keyof typeof SUBJECT_BY_CODE];
              const done = task.status === "completed";
              return (
                <div
                  key={task.id}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition",
                    done ? "border-line/60 bg-paper/50" : "border-line bg-surface hover:border-brand/30"
                  )}
                >
                  <button
                    onClick={() => toggleTask(task)}
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
                      done ? "border-brand bg-brand text-paper" : "border-line bg-surface hover:border-brand"
                    )}
                    aria-label={done ? "Mark pending" : "Mark complete"}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-[12.5px] font-semibold", done ? "text-muted line-through" : "text-ink")}>{task.title}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {sub?.short ?? "All subjects"} · {task.planned_minutes} min · {task.task_type}
                    </p>
                  </div>
                  {task.chapter_key && (
                    <Link
                      href={`/learn/${task.subject_code.toLowerCase()}/${task.chapter_key}`}
                      className="hidden shrink-0 rounded-lg border border-line px-2 py-1 text-[10.5px] font-semibold text-ink-soft hover:border-brand hover:text-brand sm:block"
                    >
                      Open
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="overflow-hidden border-brand/15 bg-brand-soft/40 p-5">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                <Sparkles className="h-3.5 w-3.5" /> Daily briefing
              </p>
              <span className="text-[10px] font-medium text-brand">AI</span>
            </div>
            {briefingBusy ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-4/6" />
              </div>
            ) : briefing ? (
              <Markdown className="mt-2 text-[12.5px] leading-relaxed [&_.lesson-prose]:text-[12.5px]">{briefing}</Markdown>
            ) : (
              <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
                Add a `GROQ_API_KEY` to unlock the live academic-director briefing. Your plan and analytics still work offline.
              </p>
            )}
            <Link href="/tutor" className="mt-3 inline-flex min-h-6 items-center gap-1 text-[11.5px] font-semibold text-brand hover:underline">
              Open AI tutor <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Revision queue</p>
              <Badge tone={dueCards.length ? "ochre" : "brand"}>{dueCards.length} due</Badge>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
              {dueCards.length
                ? "Spaced repetition predicts retention better than re-reading. Clear the deck in 10 minutes."
                : "Nothing due right now. Cards resurface exactly when you're about to forget them."}
            </p>
            <div className="mt-3 flex gap-2">
              <Link href="/practice?mode=flashcards" className="btn-primary flex-1 !py-2 text-[11.5px]">
                <Brain className="h-3.5 w-3.5" /> Review cards
              </Link>
              <Link href="/tests" className="btn-secondary flex-1 !py-2 text-[11.5px]">
                <ClipboardList className="h-3.5 w-3.5" /> Mock test
              </Link>
            </div>
          </Card>
        </div>
      </div>

        {/* --------------------------- daily loop --------------------------- */}
        <div className="relative grid gap-4 sm:grid-cols-2">
          <Confetti token={confetti} />
          <QuestBoard quests={quests} chest={chest} />
          <StreakStrip days={strip} streak={streak} milestone={milestone} />
        </div>

        </div>
      )}
      {tab === "path" && (
        <div role="tabpanel" id="panel-path" aria-labelledby="tab-path" className="space-y-5">
      {/* -------------------------------- the path -------------------------------- */}
      <section aria-label="Your learning path">
        <SectionHeader
          eyebrow="Your path"
          title="One stop at a time"
          subtitle={coachLine}
          action={
            <Link href="/roadmap" className="btn-secondary !px-3 !py-2 text-[11.5px]">
              <Route className="h-3.5 w-3.5" /> Full roadmap
            </Link>
          }
        />
        <div className="mt-3">
          <JourneyPath units={units} />
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {path.done} of {path.total} chapters in your subject set · {path.pct}% complete
        </p>
      </section>

        </div>
      )}
      {tab === "progress" && (
        <div role="tabpanel" id="panel-progress" aria-labelledby="tab-progress" className="space-y-5">
      {/* ------------------------------ momentum row ------------------------------ */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DailyGoal minutesToday={minutesToday} target={profile?.daily_study_minutes ?? 180} streak={streak} daysLeft={daysLeft} />
        <Card className="p-4">
          <p className="eyebrow">Momentum</p>
          <div className="mt-2">
            <XpBar level={level} />
          </div>
          <div className="mt-3">
            <BadgeShelf badges={badges} limit={3} />
          </div>
        </Card>
        {diagnostic ? (
          <Card className="p-4">
            <p className="eyebrow">Readiness check</p>
            <div className="mt-1 flex items-baseline gap-2">
              <p className="font-display text-3xl font-semibold leading-none text-ink">
                <CountUp value={diagnostic.score} suffix="%" />
              </p>
              <Badge tone={diagnostic.score >= 78 ? "brand" : diagnostic.score >= 60 ? "ochre" : "rose"}>{diagnostic.level.name}</Badge>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Taken {shortDate(diagnostic.takenAt.slice(0, 10))} · {diagnostic.correct}/{diagnostic.itemCount} correct · band{" "}
              {diagnostic.band.low}–{diagnostic.band.high}%
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link href="/diagnostic" className="inline-flex min-h-6 items-center text-[11.5px] font-semibold text-brand hover:underline">
                See the full report
              </Link>
              <Link href="/planner" className="inline-flex min-h-6 items-center text-[11.5px] font-semibold text-ink-soft hover:underline">
                Rebuild the plan
              </Link>
            </div>
          </Card>
        ) : (
          <DiagnosticPrompt compact />
        )}
        <LevelLadder level={level} />
      </div>

      {/* --------------------------- activity + weak spots --------------------------- */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Consistency</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-ink">Study minutes · last 14 days</h3>
            </div>
            <Badge tone="brand">
              <TrendingUp className="h-3 w-3" /> {formatMinutes(weekly.reduce((s, d) => s + d.minutes, 0))}
            </Badge>
          </div>
          <div className="mt-4">
            <BarChart data={chartData} height={132} target={profile?.daily_study_minutes ?? 180} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line-soft pt-3 text-[11px] text-muted">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand" /> Daily minutes</span>
            <span className="flex items-center gap-1"><span className="h-2 w-3 border-t border-dashed border-ochre" /> Target {formatMinutes(profile?.daily_study_minutes ?? 180)}</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Diagnostics</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-ink">Where marks leak</h3>
            </div>
            <Link href="/analytics" className="inline-flex min-h-6 items-center text-[11px] font-semibold text-brand hover:underline">
              Full report
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {weak.length === 0 && (
              <p className="rounded-xl border border-dashed border-line bg-paper/60 px-3 py-5 text-center text-[11.5px] text-muted">
                Solve a practice set to surface your weak chapters automatically.
              </p>
            )}
            {weak.map((w) => (
              <Link key={w.chapter.id} href={`/practice?chapter=${w.chapter.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 hover:border-brand/30">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-soft text-[11px] font-bold text-rose">
                  {w.accuracy}%
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-ink">{w.chapter.title}</p>
                  <p className="text-[10.5px] text-muted">
                    {SUBJECT_BY_CODE[w.chapter.subject].short} · {w.attempts} attempts · {w.chapter.marks} marks
                  </p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted" />
              </Link>
            ))}
          </div>
          {subjectTimeSafe(subjects, perSubject) && (
            <div className="mt-4 border-t border-line-soft pt-3">
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">Subject readiness</p>
              <SubjectBars rows={perSubject.map((p, i) => ({ label: SUBJECT_BY_CODE[p.code].short, value: p.score, color: CHART_COLORS[i % CHART_COLORS.length] }))} />
            </div>
          )}
        </Card>
      </div>

        {/* --------------------------- records + league --------------------------- */}
        <div className="grid gap-4 sm:grid-cols-2">
          <RecordList rows={records} />
          <LeagueCard compare={compare} />
        </div>

        <BadgeGrid badges={badges} />

      {/* ------------------------------- recent -------------------------------- */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/tests" className="card flex items-center gap-3 p-4 hover:border-brand/30">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand"><ClipboardList className="h-4 w-4" /></span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-ink">Mock tests</p>
            <p className="text-[10.5px] text-muted">{exams.length ? `${exams.length} attempts · last ${Math.round(Number(exams[0]?.percentage ?? 0))}%` : "Start with a diagnostic"}</p>
          </div>
        </Link>
        <Link href="/practice" className="card flex items-center gap-3 p-4 hover:border-brand/30">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ochre-soft text-ochre"><Brain className="h-4 w-4" /></span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-ink">Practice engine</p>
            <p className="text-[10.5px] text-muted">{attempts.length ? `${attempts.length} questions attempted` : "Adaptive drills by chapter"}</p>
          </div>
        </Link>
        <Link href="/learn" className="card flex items-center gap-3 p-4 hover:border-brand/30">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-plum-soft text-plum"><BookOpen className="h-4 w-4" /></span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-ink">Your notes</p>
            <p className="text-[10.5px] text-muted">{Object.values(notes).filter((n) => n?.trim()).length} chapters annotated · {Object.values(lessonState).filter((l) => l.bookmarked).length} saved</p>
          </div>
        </Link>
      </div>
        </div>
      )}
      {tab === "subjects" && (
        <div role="tabpanel" id="panel-subjects" aria-labelledby="tab-subjects" className="space-y-5">
      {/* ------------------------------- subjects ------------------------------- */}
      <div>
        <SectionHeader
          eyebrow="Curriculum"
          title="Subject mastery"
          subtitle="Weighted by board marks. Open any subject to see chapter-level evidence."
          action={
            <Link href="/learn" className="btn-secondary !py-2 text-xs">
              <BookOpen className="h-3.5 w-3.5" /> All subjects
            </Link>
          }
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {selectedSubjects.map((p) => {
            const s = SUBJECT_BY_CODE[p.code];
            const subStats = Object.values(stats).filter((st) => st.chapter.subject === p.code);
            const done = subStats.filter((st) => st.completed).length;
            const next = subStats.find((st) => !st.completed);
            const band = predictedBand(p.score, p.code);
            return (
              <Tilt key={p.code} max={4}>
              <Link href={`/learn/${p.code.toLowerCase()}`} className="group card block p-4 transition hover:border-brand/30 hover:shadow-float">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[16px] font-semibold text-ink">{s.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {s.cbseCode} · {s.marks.theory} marks theory
                    </p>
                  </div>
                  <Ring value={p.score} size={46} stroke={5} label={<span className="font-display text-[13px] font-semibold">{p.score}</span>} />
                </div>
                <div className="mt-3 flex items-center justify-between text-[10.5px] text-muted">
                  <span>{done}/{p.total} chapters</span>
                  <span>Projected {band.band}</span>
                </div>
                <Progress value={p.score} className="mt-2" tone={p.score >= 70 ? "brand" : p.score >= 40 ? "ochre" : "rose"} />
                {next && (
                  <p className="mt-2.5 flex items-center gap-1 truncate text-[11px] font-medium text-ink-soft">
                    Next: <span className="truncate">{next.chapter.title}</span>
                  </p>
                )}
              </Link>
              </Tilt>
            );
          })}
        </div>
      </div>

        </div>
      )}
    </div>
  );
}

// helpers used only for a subtle conditional
function subjectTimeSafe(subjects: string[], per: { code: string; score: number }[]) {
  return subjects.length > 1 && per.length > 1;
}
