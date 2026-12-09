"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Gauge,
  Map as MapIcon,
  Sparkles,
  Timer,
  Wand2,
} from "lucide-react";
import { Badge, Card, Progress } from "@/components/ui";
import { Aurora } from "@/components/motion";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { diagnosticSize, runway, selectionSummary, subjectGroups } from "@/lib/onboarding";
import { useStudent } from "@/lib/store";
import { cn, daysBetween, shortDate, todayKey } from "@/lib/utils";

/**
 * The set-up journey.
 *
 * A scroll, not a form: five scenes, each one a physical card in space that swings into place
 * as you reach it. The only inputs are the three that change the plan — which subjects, how many
 * minutes a day, which date. Everything else on screen is a consequence, computed.
 *
 * Motion is transform-only, driven by a rAF loop, and switched off entirely under
 * `prefers-reduced-motion`. No new dependency, no canvas, no 3D library — and no opacity
 * animation, because fading text is what silently fails a contrast audit.
 */

const STEPS = ["Opening", "Subjects", "Runway", "Launch"] as const;

const MINUTE_CHOICES = [60, 90, 120, 150, 180, 240, 300];
const TARGET_CHOICES = [80, 85, 90, 95];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, subjects, updateProfile, toast, status } = useStudent();

  const [codes, setCodes] = useState<string[]>(subjects.length ? subjects : ["ACC", "BST", "ECO", "ENG"]);
  const [name, setName] = useState(profile?.full_name ?? "");
  const [examDate, setExamDate] = useState(profile?.exam_date ?? "2027-02-16");
  const [dailyMinutes, setDailyMinutes] = useState(profile?.daily_study_minutes ?? 180);
  const [target, setTarget] = useState(profile?.target_score ?? 95);
  const [reduced, setReduced] = useState(false);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const sceneRefs = useRef<(HTMLElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const summary = useMemo(() => selectionSummary(codes), [codes]);
  const plan = useMemo(() => runway({ examDate, dailyMinutes, subjectCodes: codes }), [examDate, dailyMinutes, codes]);
  const groups = useMemo(() => subjectGroups(), []);
  const daysLeft = Math.max(0, daysBetween(new Date(), examDate));

  /* ------------------------------ motion driver ------------------------------ */

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduced) {
      cardRefs.current.forEach((card) => {
        if (card) card.style.transform = "";
      });
      return;
    }

    const wide = window.matchMedia("(min-width: 640px)");
    let raf = 0;
    const paint = () => {
      raf = 0;
      if (!wide.matches) {
        // A 360 px screen has no room for a tilted card; flat text always wins.
        cardRefs.current.forEach((card) => {
          if (card) card.style.transform = "";
        });
        return;
      }
      const vh = window.innerHeight || 1;
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const centre = rect.top + rect.height / 2;
        // -1 while the card sits below the fold, 0 when centred, +1 once it has passed.
        const depth = Math.max(-1, Math.min(1, (centre - vh / 2) / vh));
        const tilt = i % 2 === 0 ? 1 : -1;
        card.style.transform = [
          "perspective(1400px)",
          `rotateX(${(depth * -9).toFixed(2)}deg)`,
          `rotateY(${(depth * tilt * 5).toFixed(2)}deg)`,
          `translateZ(${(-Math.abs(depth) * 46).toFixed(1)}px)`,
          `scale(${(1 - Math.abs(depth) * 0.035).toFixed(3)})`,
        ].join(" ");
      });
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reduced]);

  /* Active stage for the rail — cheap, fires on scene boundaries only. */
  useEffect(() => {
    const nodes = sceneRefs.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const idx = nodes.indexOf(visible.target as HTMLElement);
        if (idx >= 0) setStep(Math.max(0, idx - 1));
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: [0.2, 0.6, 0.9] }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const node = sceneRefs.current[index];
      if (!node) return;
      node.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    },
    [reduced]
  );

  const toggle = (code: string) =>
    setCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  const save = useCallback(
    async (thenGo: boolean) => {
      setSaving(true);
      try {
        await updateProfile({
          full_name: name.trim() || profile?.full_name || "Student",
          selected_subject_codes: codes,
          exam_date: examDate,
          daily_study_minutes: dailyMinutes,
          target_score: target,
          onboarding_completed: true,
        });
        if (thenGo) router.push("/diagnostic");
        else {
          toast("Set-up saved — your path is ready");
          router.push("/roadmap");
        }
      } catch {
        toast("Could not save your set-up yet. Try again in a moment.", "error");
      } finally {
        setSaving(false);
      }
    },
    [updateProfile, name, profile?.full_name, codes, examDate, dailyMinutes, target, router, toast]
  );

  if (status !== "ready") {
    return <div className="h-72 animate-pulse rounded-2xl bg-paper-deep/60" aria-hidden="true" />;
  }

  const ready = codes.length > 0;

  return (
    <div className="relative -mx-3 -mt-2 pb-24 sm:-mx-6">
      {/* stage rail */}
      <div className="sticky top-16 z-30 mx-3 mb-3 rounded-2xl border border-line bg-paper/95 px-3 py-2 backdrop-blur-md sm:mx-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Set-up</p>
          <ol className="flex items-center gap-1.5" aria-label="Onboarding steps">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-500",
                    i === step ? "w-6 bg-brand" : i < step ? "w-1.5 bg-brand/60" : "w-1.5 bg-line"
                  )}
                />
                <span className="sr-only">
                  {label}
                  {i === step ? " (current)" : ""}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-[10.5px] font-semibold text-ink-soft">
            {Math.min(STEPS.length, step + 1)} / {STEPS.length}
          </p>
        </div>
      </div>

      {/* ------------------------------- scene 1 ------------------------------- */}
      <section ref={(el) => void (sceneRefs.current[0] = el)} className="relative scroll-mt-28 px-4 py-10 sm:px-6 sm:py-14">
        <div ref={(el) => void (cardRefs.current[0] = el)} className="scene-card w-full will-change-transform">
          <div className="relative">
            {/* Clipped to the card: the aurora is decoration, never a reason to pan. */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
              <Aurora className="opacity-60" />
            </div>
            {/* depth stack */}
            <div aria-hidden="true" className="pointer-events-none absolute right-0 -top-8 hidden [transform-style:preserve-3d] sm:block">
              <div className="h-24 w-40 rotate-6 rounded-2xl border border-line bg-surface/80 shadow-float backdrop-blur-sm [transform:translateZ(-70px)]" />
              <div className="-mt-16 ml-8 h-24 w-40 -rotate-3 rounded-2xl border border-brand/20 bg-brand-soft/80 shadow-float backdrop-blur-sm [transform:translateZ(-30px)]" />
              <div className="-mt-14 ml-16 flex h-24 w-40 rotate-2 items-center justify-center rounded-2xl border border-ochre/25 bg-ochre-soft shadow-float [transform:translateZ(10px)]">
                <p className="font-display text-2xl font-semibold text-ochre">90</p>
              </div>
            </div>

            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-brand">
              <Sparkles className="h-3 w-3" /> Before the plan
            </p>
            <h1 className="mt-4 max-w-xl font-display text-[34px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[46px]">
              One paper.
              <br />
              <span className="text-brand">Your whole Class XII.</span>
            </h1>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink-soft">
              Three questions, two minutes. Then a diagnostic that is built from your answers — not a generic
              sample paper — and a plan written from where you actually are.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <button
                onClick={() => goTo(1)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13.5px] font-bold text-paper shadow-float transition hover:bg-brand-600 active:scale-[0.99]"
              >
                Begin <ArrowDown className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                <Clock className="h-3.5 w-3.5" /> ~2 minutes
              </span>
            </div>
            <p className="mt-5 text-[10.5px] uppercase tracking-[0.16em] text-muted">Scroll to continue</p>
          </div>
        </div>
      </section>

      {/* ------------------------------- scene 2 ------------------------------- */}
      <section ref={(el) => void (sceneRefs.current[1] = el)} className="relative scroll-mt-28 px-4 py-10 sm:px-6 sm:py-14">
        <div ref={(el) => void (cardRefs.current[1] = el)} className="scene-card w-full will-change-transform">
          <Card className="p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Step 1 · Subjects</p>
              <Badge tone={ready ? "brand" : "rose"}>{codes.length} chosen</Badge>
            </div>
            <h2 className="mt-1.5 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px]">
              What are you sitting for?
            </h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              Your diagnostic only asks about what you pick here. Marks are weighted, so dropping a subject changes
              the plan, not just the list.
            </p>

            <fieldset className="mt-4">
              <legend className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Core</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {groups.core.map((s) => {
                  const on = codes.includes(s.code);
                  return (
                    <button
                      key={s.code}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.code)}
                      className={cn(
                        "flex min-h-14 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.99]",
                        on ? "border-brand bg-brand-soft/70" : "border-line bg-surface hover:border-brand/30"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{s.short}</span>
                        <span className="block text-[10px] text-muted">
                          {s.marks.theory} marks · {s.cbseCode}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          on ? "border-brand bg-brand text-paper" : "border-line bg-surface"
                        )}
                        aria-hidden="true"
                      >
                        {on && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-4">
              <legend className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Optional</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {groups.optional.map((s) => {
                  const on = codes.includes(s.code);
                  return (
                    <button
                      key={s.code}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.code)}
                      className={cn(
                        "flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition active:scale-[0.99]",
                        on ? "border-brand bg-brand-soft/70" : "border-line bg-surface/70 hover:border-brand/30"
                      )}
                    >
                      <span className="truncate text-[12px] font-semibold text-ink">{s.short}</span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          on ? "border-brand bg-brand text-paper" : "border-line bg-surface"
                        )}
                        aria-hidden="true"
                      >
                        {on && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-4 rounded-xl border border-line bg-paper-deep/50 px-3 py-2.5">
              <p className="text-[11.5px] font-semibold text-ink">
                {ready
                  ? `${summary.count} subjects · ${summary.chapters} chapters · ${diagnosticSize(summary.count)} questions · ~${summary.minutes} min`
                  : "Pick at least one subject to continue."}
              </p>
              <p className="mt-0.5 text-[10.5px] text-muted">Every subject gets recall, understanding, application and analysis items.</p>
            </div>

            <button
              onClick={() => goTo(2)}
              disabled={!ready}
              className={cn(
                "mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-[13.5px] font-bold transition",
                ready ? "bg-brand text-paper hover:bg-brand-600" : "cursor-not-allowed bg-paper-deep text-muted"
              )}
            >
              Next: your runway <ArrowRight className="h-4 w-4" />
            </button>
          </Card>
        </div>
      </section>

      {/* ------------------------------- scene 3 ------------------------------- */}
      <section ref={(el) => void (sceneRefs.current[2] = el)} className="relative scroll-mt-28 px-4 py-10 sm:px-6 sm:py-14">
        <div ref={(el) => void (cardRefs.current[2] = el)} className="scene-card w-full will-change-transform">
          <Card className="p-5 sm:p-7">
            <p className="eyebrow">Step 2 · Runway</p>
            <h2 className="mt-1.5 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px]">
              How much time is actually left?
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">Board exam date</span>
                <span className="relative mt-1 block">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="date"
                    value={examDate}
                    min={todayKey()}
                    onChange={(e) => setExamDate(e.target.value || examDate)}
                    className="input pl-9"
                  />
                </span>
              </label>
              <div>
                <span className="label">Daily study minutes</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {MINUTE_CHOICES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={dailyMinutes === m}
                      onClick={() => setDailyMinutes(m)}
                      className={cn(
                        "min-h-9 rounded-lg border px-2.5 text-[11.5px] font-semibold transition",
                        dailyMinutes === m ? "border-brand bg-brand text-paper" : "border-line bg-surface text-ink-soft hover:border-brand/30"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <span className="label">Target score</span>
              <div className="mt-1 flex gap-1.5">
                {TARGET_CHOICES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={target === t}
                    onClick={() => setTarget(t)}
                    className={cn(
                      "min-h-9 flex-1 rounded-lg border text-[11.5px] font-semibold transition",
                      target === t ? "border-brand bg-brand text-paper" : "border-line bg-surface text-ink-soft hover:border-brand/30"
                    )}
                  >
                    {t}%+
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: "Days left", value: plan.daysLeft },
                { label: "Study hours", value: plan.totalHours },
                { label: "Chapters/day", value: plan.chaptersPerDay },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-line bg-surface p-3">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted">{s.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold leading-none text-ink">{s.value}</p>
                </div>
              ))}
            </div>

            <div
              className={cn(
                "mt-3 rounded-xl border px-3 py-2.5",
                plan.verdict === "comfortable" && "border-brand/25 bg-brand-soft/60 text-brand",
                plan.verdict === "workable" && "border-line bg-paper-deep/60 text-ink-soft",
                plan.verdict === "tight" && "border-ochre/30 bg-ochre-soft/70 text-ochre",
                plan.verdict === "impossible" && "border-rose/30 bg-rose-soft/70 text-rose"
              )}
            >
              <p className="text-[11.5px] font-semibold leading-relaxed">{plan.message}</p>
            </div>

            <p className="mt-3 text-[10.5px] text-muted">
              Ends {shortDate(examDate)} · {daysLeft} days from today. You can change any of this later in Settings.
            </p>

            <button
              onClick={() => goTo(3)}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13.5px] font-bold text-paper transition hover:bg-brand-600"
            >
              Next: your name <ArrowRight className="h-4 w-4" />
            </button>
          </Card>
        </div>
      </section>

      {/* ------------------------------- scene 4 ------------------------------- */}
      <section ref={(el) => void (sceneRefs.current[3] = el)} className="relative scroll-mt-28 px-4 py-10 sm:px-6 sm:py-14">
        <div ref={(el) => void (cardRefs.current[3] = el)} className="scene-card w-full will-change-transform">
          <Card className="p-5 sm:p-7">
            <p className="eyebrow">Step 3 · You</p>
            <h2 className="mt-1.5 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px]">
              What should the plan call you?
            </h2>
            <label className="mt-4 block">
              <span className="label">First name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav"
                autoComplete="given-name"
                className="input mt-1"
                maxLength={40}
              />
            </label>
            <p className="mt-2 text-[11px] text-muted">
              It appears in your greeting and nowhere public. You can skip it — the plan works either way.
            </p>

            <div className="mt-5 rounded-2xl border border-brand/20 bg-gradient-to-br from-[#0c2a22] to-[#0b5d46] p-4 text-paper">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-100/90">Your check, ready to go</p>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="font-display text-3xl font-semibold leading-none">{diagnosticSize(summary.count)}</p>
                <p className="text-[11.5px] text-emerald-50/80">questions · ~{summary.minutes} min</p>
              </div>
              <p className="mt-2 flex flex-wrap gap-1.5">
                {codes.map((c) => (
                  <span key={c} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                    {SUBJECT_BY_CODE[c]?.short ?? c}
                  </span>
                ))}
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                onClick={() => save(false)}
                disabled={!ready || saving}
                className={cn(
                  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-[13.5px] font-bold transition",
                  ready && !saving ? "bg-brand text-paper hover:bg-brand-600" : "cursor-not-allowed bg-paper-deep text-muted"
                )}
              >
                {saving ? <Timer className="h-4 w-4 animate-spin" /> : <MapIcon className="h-4 w-4" />}
                {saving ? "Saving…" : "Open my roadmap"}
              </button>
              <button
                onClick={() => save(true)}
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-4 text-[12px] font-semibold text-ink-soft transition hover:bg-paper-deep/60"
              >
                <Gauge className="h-3.5 w-3.5" /> Take the readiness check first ({diagnosticSize(summary.count)} questions)
              </button>
            </div>
            <p className="mt-3 text-center text-[10.5px] text-muted">
              Nothing is written to your planner until you finish the check.
            </p>
          </Card>
        </div>
      </section>

      {/* ------------------------------ closing scene ------------------------------ */}
      <section className="px-4 pt-8 sm:px-6">
        <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-line bg-surface/60 p-5">
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
            <Wand2 className="h-3.5 w-3.5" /> What happens next
          </p>
          <ol className="mt-3 space-y-2.5">
            {[
              `${diagnosticSize(summary.count)} questions across ${summary.count} subject${summary.count === 1 ? "" : "s"} — ten minutes of them are application, not recall.`,
              "A level, a projected band and the exact chapters that are costing marks.",
              `A ${Math.max(7, Math.min(14, Math.round(plan.daysLeft / 7)))}-day plan written into your planner, weakest chapters first.`,
            ].map((line, i) => (
              <li key={line} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
                  {i + 1}
                </span>
                <p className="text-[12px] leading-relaxed text-ink-soft">{line}</p>
              </li>
            ))}
          </ol>
          <div className="mt-3">
            <Progress value={ready ? 100 : 0} />
          </div>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[10.5px] text-muted">
            <BookOpen className="h-3 w-3" /> All content follows the CBSE 2026-27 syllabus.
          </p>
        </div>
      </section>
    </div>
  );
}
