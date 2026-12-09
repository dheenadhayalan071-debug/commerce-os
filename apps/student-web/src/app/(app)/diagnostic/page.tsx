"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Brain,
  Check,
  Clock,
  Compass,
  Gauge,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  X,
} from "lucide-react";
import { Badge, Card, Progress, Ring, Segmented } from "@/components/ui";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { buildDiagnosticPaper, type DiagnosticPaper } from "@/lib/diagnostic-bank";
import {
  DIAGNOSTIC_TITLE,
  SKILL_LABEL,
  bandLabel,
  buildDiagnosticPlan,
  latestDiagnostic,
  scoreDiagnostic,
  type DiagnosticAnswer,
  type DiagnosticResult,
  type DiagnosticSkill,
} from "@/lib/diagnostic";
import type { PlannedTask } from "@/lib/plan";
import { useStudent } from "@/lib/store";
import { ScrollProgress } from "@/components/motion";
import { cn, formatMinutes, shortDate } from "@/lib/utils";

type Phase = "intro" | "test" | "result";

const SKILL_ICON: Record<DiagnosticSkill, React.ReactNode> = {
  recall: <Layers className="h-4 w-4" />,
  concept: <Compass className="h-4 w-4" />,
  application: <Target className="h-4 w-4" />,
  analysis: <Brain className="h-4 w-4" />,
};

const LETTERS = ["A", "B", "C", "D"];

function mmss(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function DiagnosticPage() {
  const router = useRouter();
  const { subjects, profile, exams, saveExam, syncRoadmap, toast, status } = useStudent();

  const [phase, setPhase] = useState<Phase>("intro");
  const [mode, setMode] = useState<"quick" | "full">("full");
  const [paper, setPaper] = useState<DiagnosticPaper | null>(null);
  const [answers, setAnswers] = useState<Record<string, DiagnosticAnswer>>({});
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const [breakPending, setBreakPending] = useState(false);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [plan, setPlan] = useState<PlannedTask[]>([]);
  const [saving, setSaving] = useState(false);
  const [planWritten, setPlanWritten] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  /** True once the student chose to retake, so the saved result does not jump back in. */
  const [freshStart, setFreshStart] = useState(false);

  const itemStartedAt = useRef<number>(Date.now());
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const stored = useMemo(() => latestDiagnostic(exams), [exams]);
  const previewPaper = useMemo(() => buildDiagnosticPaper({ subjects, seed: 7, mode }), [subjects, mode]);

  /* A student who has not set up their subjects is walked through the journey first. */
  const needsSetup = Boolean(profile && !profile.onboarding_completed && !paper);
  useEffect(() => {
    if (needsSetup) router.replace("/onboarding");
  }, [needsSetup, router]);

  /* Return to the last result instead of showing the intro again. */
  useEffect(() => {
    if (phase === "intro" && !paper && !freshStart && stored) {
      setResult(stored);
      setPlan(buildDiagnosticPlan(stored, { dailyMinutes: profile?.daily_study_minutes ?? 180 }));
      setPhase("result");
    }
  }, [phase, paper, stored, freshStart, profile?.daily_study_minutes]);

  /* Elapsed timer, only while the paper is open. */
  useEffect(() => {
    if (phase !== "test" || startedAt == null) return;
    const id = window.setInterval(() => setClock(Math.round((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [phase, startedAt]);

  const current = paper?.items[index] ?? null;
  const total = paper?.items.length ?? 0;
  const answeredCount = Object.values(answers).filter((a) => a.choice != null).length;
  const sectionSize = total ? Math.ceil(total / 3) : 0;
  const section = total ? Math.min(3, Math.floor(index / sectionSize) + 1) : 1;

  const start = useCallback(() => {
    setFreshStart(true);
    const built = buildDiagnosticPaper({ subjects, seed: Date.now() % 100000, mode });
    setPaper(built);
    setAnswers({});
    setIndex(0);
    setBreakPending(false);
    setPlanWritten(false);
    setStartedAt(Date.now());
    setClock(0);
    itemStartedAt.current = Date.now();
    setPhase("test");
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [subjects, mode]);

  /* Focus the prompt on each new question so screen readers announce it. */
  useEffect(() => {
    if (phase === "test") headingRef.current?.focus();
  }, [phase, index]);

  const choose = useCallback(
    (choice: number) => {
      if (!current) return;
      const seconds = Math.max(1, Math.round((Date.now() - itemStartedAt.current) / 1000));
      setAnswers((prev) => ({ ...prev, [current.id]: { itemId: current.id, choice, seconds } }));
    },
    [current]
  );

  const finish = useCallback(async () => {
    if (!paper) return;
    const list = paper.items.map(
      (it) => answers[it.id] ?? { itemId: it.id, choice: null, seconds: 0 }
    );
    const scored = scoreDiagnostic(paper.items, list);
    const nextPlan = buildDiagnosticPlan(scored, { dailyMinutes: profile?.daily_study_minutes ?? 180 });
    setResult(scored);
    setPlan(nextPlan);
    setBreakPending(false);
    setPhase("result");
    setSaving(true);
    try {
      await saveExam({
        title: DIAGNOSTIC_TITLE,
        answers: Object.fromEntries(list.map((a) => [a.itemId, a.choice == null ? "" : String(a.choice)])),
        results: {
          kind: "diagnostic",
          result: scored,
          paper: { items: paper.items.map((i) => i.id), seed: paper.seed, mode, subjects: paper.subjects },
          planPreview: nextPlan.slice(0, 8),
        },
        score: scored.correct,
        max: scored.itemCount,
        seconds: scored.seconds,
        startedAt: new Date(Date.now() - scored.seconds * 1000).toISOString(),
      });
    } catch {
      toast("Result scored, but it could not be saved to the cloud yet.", "error");
    } finally {
      setSaving(false);
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [paper, answers, profile?.daily_study_minutes, saveExam, mode, toast]);


  const advance = useCallback(() => {
    if (!paper || !current) return;
    const already = answers[current.id];
    if (!already) {
      const seconds = Math.max(1, Math.round((Date.now() - itemStartedAt.current) / 1000));
      setAnswers((prev) => ({ ...prev, [current.id]: { itemId: current.id, choice: null, seconds } }));
    }
    const nextIndex = index + 1;
    if (nextIndex >= paper.items.length) {
      void finish();
      return;
    }
    if (nextIndex % sectionSize === 0 && nextIndex < paper.items.length) {
      setBreakPending(true);
    }
    setIndex(nextIndex);
    itemStartedAt.current = Date.now();
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [paper, current, answers, index, sectionSize, finish]);

  const writePlan = useCallback(async () => {
    if (!plan.length) return;
    setSaving(true);
    const { written } = await syncRoadmap(
      plan.map((p) => ({
        subject_code: p.subject_code,
        chapter_key: p.chapter_key,
        task_type: p.task_type,
        title: p.title,
        scheduled_date: p.scheduled_date,
        planned_minutes: p.planned_minutes,
      }))
    );
    setSaving(false);
    setPlanWritten(true);
    if (written > 0) {
      toast(`${written} blocks written to your plan`);
      router.push("/planner");
    } else {
      toast("The plan could not be written. Your previous plan is untouched.", "error");
    }
  }, [plan, syncRoadmap, toast, router]);

  /* Keyboard: 1–4 selects, Enter continues. */
  useEffect(() => {
    if (phase !== "test" || breakPending) return;
    const onKey = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (current && idx < current.options.length) choose(idx);
      }
      if (e.key === "Enter" && current && answers[current.id]?.choice != null) advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, breakPending, current, choose, advance, answers]);

  if (needsSetup) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="font-display text-lg text-ink">Setting up your subjects…</p>
        <p className="mt-1 text-[12px] text-muted">The check is built from what you choose.</p>
      </div>
    );
  }

  if (status !== "ready") {
    return <div className="h-72 animate-pulse rounded-2xl bg-paper-deep/60" aria-hidden="true" />;
  }

  /* -------------------------------- intro -------------------------------- */
  if (phase === "intro") {
    const preview = previewPaper;
    return (
      <div className="mx-auto max-w-3xl space-y-5 pb-8">
        <ScrollProgress offset="below-header" />
        <Card className="relative overflow-hidden border-brand/15 bg-gradient-to-br from-[#0c2a22] via-[#0b3d2f] to-[#0b5d46] p-6 text-paper sm:p-8">
          <div className="paper-grain absolute inset-0 opacity-[0.12]" />
          <div className="relative">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-amber-100">
              <Gauge className="h-3 w-3" /> Readiness check
            </p>
            <h1 className="mt-3 font-display text-[27px] font-semibold leading-tight tracking-tight sm:text-[34px]">
              Find your real level, in {preview.estimatedMinutes} minutes.
            </h1>
            <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-emerald-50/85">
              {preview.items.length} questions across {preview.subjects.length} subjects and all four skills — recall,
              understanding, application and analysis. It writes your next two weeks from the result.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="rounded-full bg-white/10 px-2.5 py-1">{preview.items.length} questions</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">~{preview.estimatedMinutes} min</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">{preview.sections} sections</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">No negative marking</span>
            </div>
            <button
              onClick={start}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-paper px-5 text-[14px] font-bold text-brand transition hover:bg-white active:scale-[0.99] sm:w-auto"
            >
              Start the readiness check <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">What it measures</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {(["recall", "concept", "application", "analysis"] as DiagnosticSkill[]).map((skill) => (
              <li key={skill} className="flex gap-3 rounded-xl border border-line bg-surface p-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  {SKILL_ICON[skill]}
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink">{SKILL_LABEL[skill]}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                    {skill === "recall" && "Definitions, formats and facts the paper assumes you know cold."}
                    {skill === "concept" && "Distinctions and reasoning — why, not just what."}
                    {skill === "application" && "Numbers, cases and scenarios: where most marks leak."}
                    {skill === "analysis" && "Compare, evaluate, justify — the 6-mark end of the paper."}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-ochre-soft/70 px-3 py-2 text-[11.5px] leading-relaxed text-ochre">
            Answer honestly and do not look anything up. A flattering score builds the wrong plan.
          </p>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Depth</p>
              <p className="mt-1 text-[12px] text-muted">
                {mode === "full"
                  ? `Full check — ${preview.items.length} questions across every skill.`
                  : `Quick check — ${preview.items.length} questions, ${preview.estimatedMinutes} minutes.`}
              </p>
            </div>
            <Segmented
              value={mode}
              onChange={(m) => setMode(m)}
              items={[
                { id: "full", label: "Full" },
                { id: "quick", label: "Quick" },
              ]}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {preview.subjects.map((c) => (
              <span key={c} className="rounded-full border border-line bg-paper-deep/70 px-2 py-0.5 text-[10.5px] font-semibold text-ink-soft">
                {SUBJECT_BY_CODE[c]?.short ?? c}
              </span>
            ))}
            <Link href="/onboarding" className="ml-1 inline-flex min-h-6 items-center text-[10.5px] font-semibold text-brand hover:underline">
              Change subjects
            </Link>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
            {preview.items.length} questions, one per skill per subject. Your result is saved to your account so the
            dashboard and planner can use it.
          </p>
          {preview.subjects.length === 0 && (
            <p className="mt-2 rounded-lg border border-rose/30 bg-rose-soft/70 px-2.5 py-2 text-[11px] font-semibold text-rose">
              No subjects selected — choose them first, or the check falls back to all nine.
            </p>
          )}
        </Card>

        <div className="flex flex-col gap-2">
          {stored && (
            <button
              onClick={() => {
                setResult(stored);
                setPlan(buildDiagnosticPlan(stored, { dailyMinutes: profile?.daily_study_minutes ?? 180 }));
                setPhase("result");
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper-deep/60"
            >
              View last result ({bandLabel(stored.score)})
            </button>
          )}
        </div>
      </div>
    );
  }

  /* --------------------------------- test --------------------------------- */
  if (phase === "test" && paper && current) {
    const selected = answers[current.id]?.choice ?? null;
    const isLast = index === paper.items.length - 1;

    if (breakPending) {
      const doneSection = Math.floor(index / sectionSize);
      return (
        <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-4 pb-8">
          <Card className="animate-fade-up p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-4 eyebrow justify-center">Section {doneSection} of 3 complete</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              {answeredCount} of {total} answered
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Stand up, roll your shoulders, take three slow breaths. The next section asks you to apply, not remember.
            </p>
            <button
              onClick={() => {
                setBreakPending(false);
                itemStartedAt.current = Date.now();
              }}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13.5px] font-bold text-paper transition hover:bg-brand-600"
            >
              Continue · section {doneSection + 1}
              <ArrowRight className="h-4 w-4" />
            </button>
          </Card>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-2xl pb-10">
        {/* progress header */}
        <div className="sticky top-0 z-20 -mx-1 mb-4 border-b border-line-soft bg-paper/95 px-1 py-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setConfirmExit(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold text-muted transition hover:bg-paper-deep/60"
            >
              <X className="h-3.5 w-3.5" /> Exit
            </button>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink-soft">
              {index + 1} / {total}
            </p>
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-paper-deep px-2 py-1 text-[11.5px] font-semibold text-ink-soft">
              <Timer className="h-3.5 w-3.5" /> {mmss(clock)}
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answeredCount}
            aria-label="Questions answered"
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
              style={{ width: `${total ? (answeredCount / total) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div key={current.id} className="animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{SUBJECT_BY_CODE[current.subject]?.short ?? current.subject}</Badge>
            <Badge tone="muted">{SKILL_LABEL[current.skill]}</Badge>
            <span className="ml-auto text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
              Section {section} of 3
            </span>
          </div>

          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 font-display text-[21px] font-semibold leading-snug tracking-tight text-ink outline-none sm:text-[24px]"
          >
            {current.prompt}
          </h2>

          <div role="radiogroup" aria-label="Answer options" className="mt-4 space-y-2.5">
            {current.options.map((option, i) => {
              const active = selected === i;
              return (
                <button
                  key={option}
                  role="radio"
                  aria-checked={active}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition active:scale-[0.995]",
                    active
                      ? "border-brand bg-brand-soft/70 shadow-[0_1px_0_rgba(11,93,70,0.12)]"
                      : "border-line bg-surface hover:border-brand/30 hover:bg-paper-deep/40"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11.5px] font-bold",
                      active ? "bg-brand text-paper" : "bg-paper-deep text-ink-soft"
                    )}
                    aria-hidden="true"
                  >
                    {LETTERS[i]}
                  </span>
                  <span className="text-[13.5px] leading-relaxed text-ink">{option}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={advance}
              disabled={selected == null}
              className={cn(
                "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-[13.5px] font-bold transition",
                selected == null
                  ? "cursor-not-allowed bg-paper-deep text-muted"
                  : "bg-brand text-paper hover:bg-brand-600 active:scale-[0.99]"
              )}
            >
              {isLast ? "Finish and see my level" : "Next question"} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">
            No feedback until the end — that is what keeps the score honest. Keys 1–4 work too.
          </p>
        </div>

        {confirmExit && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="exit-title">
            <Card className="w-full max-w-sm animate-fade-up p-5">
              <h3 id="exit-title" className="font-display text-lg font-semibold text-ink">
                Leave the check?
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                Answers from this attempt are discarded. Nothing is saved until you finish.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setConfirmExit(false)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-line text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper-deep/60"
                >
                  Keep going
                </button>
                <button
                  onClick={() => {
                    setConfirmExit(false);
                    setFreshStart(true);
                    setPhase("intro");
                    setPaper(null);
                  }}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-rose text-[12.5px] font-bold text-paper transition hover:bg-rose/90"
                >
                  Leave
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  /* -------------------------------- result -------------------------------- */
  if (phase === "result" && result) {
    const weakestSubject = result.subjects[0] ?? null;
    const dayOne = plan.filter((t) => t.scheduled_date === plan[0]?.scheduled_date).slice(0, 4);

    return (
      <div className="mx-auto max-w-3xl space-y-5 pb-10">
        <Card className="relative overflow-hidden border-brand/15 bg-gradient-to-br from-[#0c2a22] via-[#0b3d2f] to-[#0b5d46] p-6 text-paper sm:p-7">
          <div className="paper-grain absolute inset-0 opacity-[0.12]" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="shrink-0">
              <Ring
                value={result.score}
                size={124}
                stroke={11}
                tone="brand"
                track="rgba(255,255,255,0.18)"
                label={<span className="font-display text-3xl font-semibold text-paper">{result.score}%</span>}
                sublabel={<span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-100/80">Readiness</span>}
              />
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/20 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-100">
                <Sparkles className="h-3 w-3" /> {result.level.name}
              </p>
              <h1 className="mt-2.5 font-display text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">
                {result.headline}
              </h1>
              <p className="mt-2 text-[12.5px] leading-relaxed text-emerald-50/85">{result.level.blurb}</p>
              <p className="mt-2 text-[11px] text-emerald-100/70">
                {result.correct}/{result.itemCount} correct · {result.answered} answered · {mmss(result.seconds)} ·{" "}
                band {result.band.low}–{result.band.high}%
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Where you stand</p>
              <p className="mt-1 text-[12px] text-muted">Weakest first. Projected marks are theory-only and deliberately conservative.</p>
            </div>
            {saving && <span className="text-[11px] font-semibold text-muted">Saving…</span>}
          </div>
          <ul className="mt-4 space-y-3">
            {result.subjects.map((s) => (
              <li key={s.code}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12.5px] font-semibold text-ink">{s.short}</p>
                  <p className="text-[11.5px] font-semibold text-ink-soft">
                    {s.score}% · {s.predicted}/{SUBJECT_BY_CODE[s.code]?.marks.theory ?? 80}
                  </p>
                </div>
                <div className="mt-1.5">
                  <Progress value={s.score} tone={s.score >= 70 ? "brand" : s.score >= 45 ? "ochre" : "rose"} />
                </div>
                <p className="mt-1 text-[10.5px] text-muted">
                  {s.correct}/{s.total} correct · weakest skill: {s.weakestSkill ? SKILL_LABEL[s.weakestSkill] : "—"} · band{" "}
                  {s.band.low}–{s.band.high}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <p className="eyebrow">How you think</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {result.skills.map((s) => (
              <li key={s.skill} className="rounded-xl border border-line bg-surface p-3">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                    <span className="text-brand">{SKILL_ICON[s.skill]}</span> {s.label}
                  </p>
                  <p className="text-[12px] font-bold text-ink">{s.score}%</p>
                </div>
                <div className="mt-2">
                  <Progress value={s.score} tone={s.score >= 70 ? "brand" : s.score >= 45 ? "ochre" : "rose"} />
                </div>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">{s.blurb}</p>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <p className="eyebrow">What is already working</p>
            <ul className="mt-3 space-y-2.5">
              {result.strengths.map((s) => (
                <li key={s.title} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink">{s.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <p className="eyebrow">Where marks are leaking</p>
            {result.gaps.length ? (
              <ul className="mt-3 space-y-2">
                {result.gaps.slice(0, 4).map((g) => (
                  <li key={g.chapterId} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/learn/${g.subject.toLowerCase()}/${g.chapterId}`}
                      className="inline-flex min-h-6 items-center text-[12px] font-semibold text-brand hover:underline"
                    >
                      {g.chapterTitle}
                    </Link>
                    <span className="shrink-0 text-[10.5px] text-muted">{g.marks} marks</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[12px] text-muted">
                No chapter-level misses. Move straight to timed sections and presentation practice.
              </p>
            )}
            {result.pace.verdict === "slow" && (
              <p className="mt-3 rounded-lg bg-ochre-soft/70 px-2.5 py-2 text-[11px] leading-relaxed text-ochre">
                Pace is a risk: {result.pace.medianSeconds}s per question against a {Math.round(result.pace.expectedSeconds / result.itemCount)}s target.
                Timed sections are already in your plan.
              </p>
            )}
            {result.confidence !== "high" && (
              <p className="mt-3 rounded-lg bg-paper-deep px-2.5 py-2 text-[11px] leading-relaxed text-ink-soft">
                You left {result.itemCount - result.answered} blank. The score counts blanks as wrong — exactly as the board does —
                so treat this as the floor, not the ceiling.
              </p>
            )}
          </Card>
        </div>

        <Card className="border-brand/20 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Your two-week plan</p>
              <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-muted">{result.planSummary}</p>
            </div>
            <Badge tone="brand">{plan.length} blocks</Badge>
          </div>

          {dayOne.length > 0 && (
            <ul className="mt-4 space-y-2">
              <li className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
                Day 1 · {shortDate(dayOne[0].scheduled_date)}
              </li>
              {dayOne.map((t, i) => (
                <li key={`${t.chapter_key}-${i}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-[11px] font-bold uppercase text-brand">
                    {t.task_type.slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{t.title}</p>
                    <p className="text-[10.5px] text-muted">
                      {t.subject_code === "ALL" ? "All subjects" : SUBJECT_BY_CODE[t.subject_code]?.short ?? t.subject_code} ·{" "}
                      {formatMinutes(t.planned_minutes)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            This replaces pending blocks from today onward. Completed work and your history stay untouched.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              onClick={writePlan}
              disabled={saving || planWritten}
              className={cn(
                "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-[13.5px] font-bold transition",
                planWritten ? "bg-brand-soft text-brand" : "bg-brand text-paper hover:bg-brand-600"
              )}
            >
              {planWritten ? <Check className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
              {planWritten ? "Plan written" : "Add this plan to my planner"}
            </button>
            <button
              onClick={() => {
                setFreshStart(true);
                setPhase("intro");
                setResult(null);
                setPaper(null);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper-deep/60"
            >
              <RotateCcw className="h-4 w-4" /> Retake later
            </button>
          </div>
        </Card>

        <Card className="p-5">
          <button
            onClick={() => setReviewOpen((v) => !v)}
            aria-expanded={reviewOpen}
            disabled={!paper}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <span>
              <span className="eyebrow">Review</span>
              <span className="mt-1 block font-display text-lg font-semibold text-ink">
                Every question, with the reason
              </span>
            </span>
            <span className="text-[11.5px] font-semibold text-brand">{reviewOpen ? "Hide" : "Open"}</span>
          </button>
          {reviewOpen && paper && (
            <ul className="mt-4 space-y-3">
              {paper?.items.map((it, i) => {
                const a = answers[it.id];
                const correct = a?.choice === it.correctIndex;
                return (
                  <li key={it.id} className="rounded-xl border border-line bg-surface p-3">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Q{i + 1} · {SUBJECT_BY_CODE[it.subject]?.short} · {SKILL_LABEL[it.skill]}
                    </p>
                    <p className="mt-1 text-[12.5px] font-semibold leading-snug text-ink">{it.prompt}</p>
                    <p className={cn("mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold", correct ? "text-brand" : "text-rose")}>
                      {correct ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                      Your answer: {a?.choice != null ? it.options[a.choice] : "left blank"}
                    </p>
                    {!correct && (
                      <p className="mt-1 text-[11.5px] font-semibold text-ink-soft">
                        Correct: {it.options[it.correctIndex]}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{it.explanation}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
          <p className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Taken {new Date(result.takenAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
          <Link href="/dashboard" className="inline-flex min-h-6 items-center font-semibold text-brand hover:underline">
            Back to your journey
          </Link>
        </div>

        {weakestSubject && (
          <p className="text-center text-[11px] text-muted">
            {weakestSubject.short} is the first repair. Two focused blocks a week move it faster than spreading thin.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-display text-xl text-ink">Nothing to show yet.</p>
      <button
        onClick={() => setPhase("intro")}
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-[13px] font-bold text-paper"
      >
        Back to the start
      </button>
    </div>
  );
}
