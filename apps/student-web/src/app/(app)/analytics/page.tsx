"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Award, BarChart3, Brain, ClipboardList, Target, TrendingDown, TrendingUp } from "lucide-react";
import { useStudent } from "@/lib/store";
import { mocksOnly } from "@/lib/diagnostic";
import { CHAPTERS } from "@/content/chapters";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { predictedBand } from "@/lib/analytics";
import { AreaChart, CHART_COLORS, Donut, SubjectBars } from "@/components/charts";
import { Badge, Card, Progress, Ring, SectionHeader, Segmented, Stat } from "@/components/ui";
import { cn, formatMinutes, shortDate } from "@/lib/utils";

export default function AnalyticsPage() {
  const { stats, perSubject, readinessScore, attempts, exams: allExams, trend, subjectTime, sessions, subjects, dueCards } = useStudent();
  const exams = useMemo(() => mocksOnly(allExams), [allExams]);
  const [scope, setScope] = useState<string>("all");

  const chapters = useMemo(
    () => CHAPTERS.filter((c) => (scope === "all" ? subjects.includes(c.subject) : c.subject === scope)),
    [scope, subjects]
  );

  const attempted = Object.values(stats).filter((s) => s.attempts > 0);
  const accuracy = attempts.length ? Math.round((attempts.filter((a) => a.is_correct).length / attempts.length) * 100) : 0;
  const totalMinutes = sessions.reduce((s, x) => s + x.duration_minutes, 0);
  const strengths = [...attempted].sort((a, b) => b.accuracy - a.accuracy).slice(0, 4);
  const gaps = [...attempted].sort((a, b) => a.accuracy - b.accuracy).slice(0, 4);
  const trendData = trend.map((t) => ({ label: shortDate(t.date), value: t.accuracy }));
  const activeTrend = trend.filter((t) => t.total > 0);
  const momentum = activeTrend.length >= 2 ? activeTrend[activeTrend.length - 1].accuracy - activeTrend[0].accuracy : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Performance intelligence</p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Evidence, not encouragement.</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Every attempt updates a weighted mastery model. Readiness blends accuracy, coverage and spaced-repetition retention.
          </p>
        </div>
        <Segmented
          value={scope}
          onChange={setScope}
          items={[{ id: "all", label: "Active subjects" }, ...subjects.slice(0, 5).map((c) => ({ id: c, label: SUBJECT_BY_CODE[c]?.short ?? c }))]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex flex-col items-center justify-center gap-3 p-5 text-center">
          <Ring value={readinessScore} size={168} stroke={14} sublabel="board readiness" />
          <div>
            <p className="font-display text-lg font-semibold text-ink">
              {readinessScore >= 75 ? "Exam-ready trajectory" : readinessScore >= 45 ? "Building steadily" : "Foundation phase"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {attempted.length} chapters with evidence · {attempts.length} attempts
            </p>
          </div>
          <div className="grid w-full grid-cols-3 gap-2">
            <div className="rounded-lg bg-paper px-2 py-2">
              <p className="text-[9.5px] uppercase tracking-wider text-muted">Accuracy</p>
              <p className="font-display text-sm font-semibold text-ink">{accuracy}%</p>
            </div>
            <div className="rounded-lg bg-paper px-2 py-2">
              <p className="text-[9.5px] uppercase tracking-wider text-muted">Hours</p>
              <p className="font-display text-sm font-semibold text-ink">{Math.round(totalMinutes / 60)}</p>
            </div>
            <div className="rounded-lg bg-paper px-2 py-2">
              <p className="text-[9.5px] uppercase tracking-wider text-muted">Due</p>
              <p className="font-display text-sm font-semibold text-ink">{dueCards.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Projected board bands</p>
              <h2 className="mt-1 font-display text-lg font-semibold text-ink">Per-subject outlook</h2>
            </div>
            <Badge tone={momentum >= 0 ? "brand" : "rose"}>
              {momentum >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {momentum >= 0 ? "+" : ""}{momentum}% momentum
            </Badge>
          </div>
          <div className="mt-3 space-y-2.5">
            {perSubject.map((p) => {
              const s = SUBJECT_BY_CODE[p.code];
              const band = predictedBand(p.score, p.code);
              return (
                <Link key={p.code} href={`/learn/${p.code.toLowerCase()}`} className="block rounded-xl border border-line bg-surface px-3 py-2.5 hover:border-brand/30">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12px] font-semibold text-ink">{s?.name ?? p.code}</p>
                    <div className="flex items-center gap-2 text-[10.5px]">
                      <span className="text-muted">projected</span>
                      <span className="font-semibold text-brand">{band.band}</span>
                      <span className="text-muted">/ {band.max}</span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Progress value={p.score} className="flex-1" tone={p.score >= 70 ? "brand" : p.score >= 40 ? "ochre" : "rose"} />
                    <span className="w-8 text-right text-[10px] font-semibold text-muted">{p.score}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Attempts" value={attempts.length} sub={`${accuracy}% correct overall`} icon={<Activity className="h-3.5 w-3.5" />} tone="brand" />
        <Stat label="Mocks taken" value={exams.length} sub={exams.length ? `best ${Math.round(Math.max(...exams.map((e) => Number(e.percentage ?? 0))))}%` : "Start a diagnostic"} icon={<ClipboardList className="h-3.5 w-3.5" />} tone="sky" />
        <Stat label="Time invested" value={formatMinutes(totalMinutes)} sub={`${sessions.length} logged sessions`} icon={<BarChart3 className="h-3.5 w-3.5" />} tone="ochre" />
        <Stat label="Chapters complete" value={Object.values(stats).filter((s) => s.completed).length} sub={`of ${CHAPTERS.length} mapped`} icon={<Target className="h-3.5 w-3.5" />} tone="plum" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <SectionHeader eyebrow="14-day window" title="Accuracy trend" subtitle="Daily percentage of correct answers — thin data means noisy swings." />
          <div className="mt-4">
            <AreaChart data={trendData} height={150} suffix="%" target={70} />
          </div>
        </Card>

        <Card className="p-5">
          <p className="eyebrow">Time allocation</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">Where the hours went</h2>
          <div className="mt-3 flex items-center gap-4">
            <Donut
              size={124}
              thickness={15}
              segments={subjectTime.length ? subjectTime.slice(0, 6).map((s) => ({ label: s.code, value: s.minutes })) : [{ label: "none", value: 1 }]}
              center={<span className="font-display text-base font-semibold">{Math.round(totalMinutes / 60)}h</span>}
              centerSub="total"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              {subjectTime.slice(0, 6).map((s, i) => (
                <div key={s.code} className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="truncate text-muted">{SUBJECT_BY_CODE[s.code]?.short ?? "General"}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-ink">{formatMinutes(s.minutes)}</span>
                </div>
              ))}
              {subjectTime.length === 0 && <p className="text-[11px] text-muted">No sessions logged yet.</p>}
            </div>
          </div>
          <div className="mt-4 border-t border-line-soft pt-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Subject readiness</p>
            <SubjectBars rows={perSubject.map((p, i) => ({ label: SUBJECT_BY_CODE[p.code]?.short ?? p.code, value: p.score, color: CHART_COLORS[i % CHART_COLORS.length] }))} />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="flex items-center gap-1.5 eyebrow text-brand"><Award className="h-3.5 w-3.5" /> Strengths</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">Protect these</h2>
          <div className="mt-3 space-y-1.5">
            {strengths.map((s) => (
              <div key={s.chapter.id} className="flex items-center gap-2.5 rounded-lg border border-brand/15 bg-brand-soft/25 px-3 py-2">
                <span className="text-[11px] font-bold text-brand">{s.accuracy}%</span>
                <p className="min-w-0 flex-1 truncate text-[11.5px] text-ink-soft">{s.chapter.title}</p>
                <span className="text-[10px] text-muted">{s.attempts} attempts</span>
              </div>
            ))}
            {strengths.length === 0 && <p className="text-[11.5px] text-muted">Attempt questions to reveal strengths.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-1.5 eyebrow text-rose"><TrendingDown className="h-3.5 w-3.5" /> Leaks</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">Fix these first</h2>
          <div className="mt-3 space-y-1.5">
            {gaps.map((s) => (
              <Link key={s.chapter.id} href={`/practice?chapter=${s.chapter.id}`} className="flex items-center gap-2.5 rounded-lg border border-rose/15 bg-rose-soft/25 px-3 py-2 hover:border-rose/40">
                <span className="text-[11px] font-bold text-rose">{s.accuracy}%</span>
                <p className="min-w-0 flex-1 truncate text-[11.5px] text-ink-soft">{s.chapter.title}</p>
                <ArrowRight className="h-3 w-3 text-muted" />
              </Link>
            ))}
            {gaps.length === 0 && <p className="text-[11.5px] text-muted">No weak chapters detected yet.</p>}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <SectionHeader
          eyebrow="Chapter map"
          title="Mastery by chapter"
          subtitle="Dark = strong evidence. Empty = no attempt or lesson yet."
          action={<Link href="/practice" className="btn-secondary !py-2 text-[11px]"><Brain className="h-3.5 w-3.5" /> Practice now</Link>}
        />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {chapters.map((c) => {
            const s = stats[c.id];
            const m = s?.mastery ?? 0;
            const tone = m >= 80 ? "bg-brand text-paper" : m >= 60 ? "bg-brand/70 text-paper" : m >= 40 ? "bg-brand/40 text-ink" : m > 0 ? "bg-ochre-soft text-ochre" : "bg-paper-deep text-muted";
            return (
              <Link
                key={c.id}
                href={`/learn/${c.subject.toLowerCase()}/${c.id}`}
                className={cn("rounded-xl border border-line p-2.5 transition hover:border-brand/40", tone)}
                title={`${c.title} · mastery ${m}%`}
              >
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{SUBJECT_BY_CODE[c.subject]?.short} · Ch {c.no}</p>
                <p className="mt-1 line-clamp-2 text-[10.5px] font-semibold leading-snug">{c.title}</p>
                <p className="mt-1.5 text-[9.5px] font-bold text-muted">{m}% mastery</p>
              </Link>
            );
          })}
        </div>
      </Card>

      {exams.length > 0 && (
        <Card className="p-5">
          <SectionHeader eyebrow="Hall record" title="Mock test history" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-[11.5px]">
              <thead className="text-[10px] uppercase tracking-wider text-muted">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-semibold">Paper</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Score</th>
                  <th className="px-3 py-2 font-semibold">Time</th>
                  <th className="px-3 py-2 text-right font-semibold">%</th>
                </tr>
              </thead>
              <tbody>
                {exams.slice(0, 8).map((e) => {
                  const pct = Math.round(Number(e.percentage ?? 0));
                  return (
                    <tr key={e.id} className="border-b border-line-soft">
                      <td className="py-2.5 pr-3 font-medium text-ink">{e.title}</td>
                      <td className="px-3 py-2.5 text-muted">{shortDate(e.started_at)}</td>
                      <td className="px-3 py-2.5 text-muted">{e.total_score}/{e.max_score}</td>
                      <td className="px-3 py-2.5 text-muted">{formatMinutes(Math.round(Number(e.duration_seconds ?? 0) / 60))}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", pct >= 70 ? "bg-brand-soft text-brand" : pct >= 40 ? "bg-ochre-soft text-ochre" : "bg-rose-soft text-rose")}>{pct}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
