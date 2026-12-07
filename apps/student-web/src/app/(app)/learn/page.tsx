"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Bookmark, ChevronRight, Search, Sparkles } from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { CHAPTERS } from "@/content/chapters";
import { lessonFor } from "@/content/lessons";
import { overallCoverage, subjectScore } from "@/lib/analytics";
import { Badge, Card, Progress, Ring, SectionHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function LearnPage() {
  const { stats, subjects, lessonState } = useStudent();
  const [q, setQ] = useState("");
  const coverage = overallCoverage(stats);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return CHAPTERS.filter(
      (c) => c.title.toLowerCase().includes(term) || SUBJECT_BY_CODE[c.subject].name.toLowerCase().includes(term) || c.summary.toLowerCase().includes(term)
    ).slice(0, 12);
  }, [q]);

  const inProgress = useMemo(
    () =>
      Object.values(lessonState)
        .filter((l) => !l.completed)
        .slice(0, 3)
        .map((l) => CHAPTERS.find((c) => c.id === l.chapter_key))
        .filter(Boolean),
    [lessonState]
  );

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-brand/15 bg-gradient-to-br from-brand-soft/70 via-paper to-ochre-soft/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="eyebrow">Curriculum · CBSE 2026–27</p>
            <h1 className="mt-1.5 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Learn every chapter, the way it is marked.</h1>
            <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink-soft">
              Notes, formats and value points from the NCERT text, re-sequenced around how CBSE examiners award marks.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/learn/${(subjects[0] ?? "ACC").toLowerCase()}`} className="btn-primary !py-2 text-xs">
                <BookOpen className="h-3.5 w-3.5" /> Continue learning
              </Link>
              <Link href="/resources" className="btn-secondary !py-2 text-xs">
                Official syllabus library <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Ring value={coverage.pct} size={96} stroke={9} sublabel="covered" />
            <div className="text-[11.5px] text-ink-soft">
              <p className="font-semibold text-ink">{coverage.done} of {coverage.total} chapters</p>
              <p className="mt-1 text-muted">{CHAPTERS.filter((c) => lessonFor(c.id)).length} deep-dive lessons</p>
              <p className="mt-0.5 text-muted">9 subjects · 80+ topics</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          aria-label="Search chapters"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search chapters — “partnership”, “cash flow”, “yoga”, “SQL”…"
          className="input !py-3 pl-9"
        />
      </div>

      {q.trim() ? (
        <div className="space-y-2">
          <SectionHeader title={`${results.length} matches`} subtitle="Jump straight into a chapter reader." />
          {results.map((c) => {
            const s = stats[c.id];
            return (
              <Link key={c.id} href={`/learn/${c.subject.toLowerCase()}/${c.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 hover:border-brand/30">
                <span className="w-10 shrink-0 text-center">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-muted">{SUBJECT_BY_CODE[c.subject].short}</span>
                  <span className="font-display text-sm font-semibold text-ink">Ch {c.no}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{c.title}</p>
                  <p className="truncate text-[11px] text-muted">{c.summary}</p>
                </div>
                {s?.completed ? <Badge tone="brand">done</Badge> : null}
                <ChevronRight className="h-4 w-4 text-muted" />
              </Link>
            );
          })}
          {results.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-xs text-muted">No chapter matches that search.</p>}
        </div>
      ) : (
        <>
          {inProgress.length > 0 && (
            <div>
              <SectionHeader eyebrow="Pick up where you stopped" title="In progress" />
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {inProgress.map((c) => {
                  if (!c) return null;
                  return (
                    <Link key={c.id} href={`/learn/${c.subject.toLowerCase()}/${c.id}`} className="card flex items-center gap-3 p-4 hover:border-brand/30">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Bookmark className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{c.title}</p>
                        <p className="text-[10.5px] text-muted">{SUBJECT_BY_CODE[c.subject].name} · {c.minutes} min</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <SectionHeader
              eyebrow="Subject library"
              title="All subjects"
              subtitle="Your plan focuses on six — open any of the nine whenever you want."
              action={<Badge tone="brand" dot>{subjects.length} active</Badge>}
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SUBJECTS.map((s) => {
                const sc = subjectScore(stats, s.code);
                const active = subjects.includes(s.code);
                return (
                  <Link
                    key={s.code}
                    href={`/learn/${s.code.toLowerCase()}`}
                    className={cn("group card p-4 transition hover:border-brand/30 hover:shadow-float", !active && "bg-paper-deep/40")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-[16.5px] font-semibold text-ink">{s.name}</h3>
                          {!active && <Badge tone="muted">inactive</Badge>}
                        </div>
                        <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                          Code {s.cbseCode} · {s.marks.theory}+{s.marks.practical ?? s.marks.internal ?? 0} marks
                        </p>
                      </div>
                      <Ring value={sc.score} size={44} stroke={5} label={<span className="font-display text-[12px] font-semibold">{sc.score}</span>} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{s.tagline}</p>
                    <div className="mt-3 flex items-center justify-between text-[10.5px] text-muted">
                      <span>{sc.completed}/{sc.total} chapters</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-brand opacity-0 transition group-hover:opacity-100">
                        Open <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                    <Progress value={sc.score} className="mt-2" tone={sc.score >= 70 ? "brand" : sc.score >= 40 ? "ochre" : "rose"} />
                  </Link>
                );
              })}
            </div>
          </div>

          <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-plum-soft text-plum">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">Stuck on a concept?</p>
                <p className="text-[11px] text-muted">The AI tutor explains with CBSE formats, working notes and examiner traps.</p>
              </div>
            </div>
            <Link href="/tutor" className="btn-dark !py-2 text-xs">
              Ask the tutor <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </>
      )}
    </div>
  );
}
