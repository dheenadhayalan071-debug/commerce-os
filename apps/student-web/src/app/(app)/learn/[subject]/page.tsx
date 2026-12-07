"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Clock, ExternalLink, FileText, PlayCircle } from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { CHAPTERS } from "@/content/chapters";
import { lessonFor } from "@/content/lessons";
import { questionsForChapter } from "@/content/questions";
import { subjectScore } from "@/lib/analytics";
import { Badge, Card, Progress, Ring, SectionHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function SubjectPage() {
  const params = useParams<{ subject: string }>();
  const code = (params?.subject ?? "").toUpperCase();
  const subject = SUBJECT_BY_CODE[code];
  const { stats, lessonState } = useStudent();

  const chapters = useMemo(() => CHAPTERS.filter((c) => c.subject === code).sort((a, b) => a.no - b.no), [code]);

  if (!subject) {
    return (
      <Card className="p-8 text-center">
        <p className="font-display text-lg font-semibold text-ink">Subject not found</p>
        <Link href="/learn" className="btn-primary mt-4 inline-flex">Back to library</Link>
      </Card>
    );
  }

  const sc = subjectScore(stats, code);
  const grouped = chapters.reduce<Record<string, typeof chapters>>((acc, c) => {
    const key = c.part ?? "Chapters";
    acc[key] = [...(acc[key] ?? []), c];
    return acc;
  }, {});
  const questions = chapters.reduce((s, c) => s + questionsForChapter(c.id).length, 0);

  return (
    <div className="space-y-5">
      <Link href="/learn" className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All subjects
      </Link>

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-brand-soft/60 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">Code {subject.cbseCode}</Badge>
              <Badge tone="muted">{subject.group}</Badge>
              <Badge tone="ochre">{subject.marks.theory} theory marks</Badge>
            </div>
            <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight tracking-tight text-ink">{subject.name}</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{subject.tagline}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={subject.papers.syllabus} target="_blank" rel="noreferrer" className="btn-secondary !py-2 text-[11.5px]">
                <FileText className="h-3.5 w-3.5" /> Official syllabus
              </a>
              <a href={subject.papers.ncert} target="_blank" rel="noreferrer" className="btn-secondary !py-2 text-[11.5px]">
                <ExternalLink className="h-3.5 w-3.5" /> NCERT textbook
              </a>
              <a href={subject.papers.sqp} target="_blank" rel="noreferrer" className="btn-ghost !py-2 text-[11.5px]">
                SQP 2026–27 <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Ring value={sc.score} size={104} stroke={10} sublabel="mastery" />
            <div className="space-y-1.5 text-[11.5px]">
              <p className="font-semibold text-ink">{sc.completed} of {sc.total} done</p>
              <p className="text-muted">{questions} practice questions</p>
              <p className="text-muted">{chapters.filter((c) => lessonFor(c.id)).length} deep-dive lessons</p>
              <Link href={`/practice?subject=${code}`} className="mt-1 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                Practice <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          {Object.entries(grouped).map(([part, list]) => (
            <div key={part}>
              <SectionHeader eyebrow={part.includes("Part") || part.includes("Section") || part.includes("Unit") ? part : undefined} title={part.includes("Part") || part.includes("Section") || part.includes("Unit") ? "Chapters" : part} />
              <div className="mt-3 space-y-2">
                {list.map((c) => {
                  const st = stats[c.id];
                  const state = lessonState[c.id];
                  const mastery = st?.mastery ?? 0;
                  const hasLesson = Boolean(lessonFor(c.id));
                  return (
                    <Link
                      key={c.id}
                      href={`/learn/${code.toLowerCase()}/${c.id}`}
                      className="group flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 transition hover:border-brand/30 hover:shadow-sm"
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[12px] font-bold",
                          state?.completed ? "bg-brand text-paper" : mastery > 0 ? "bg-ochre-soft text-ochre" : "bg-paper-deep text-muted"
                        )}
                      >
                        {state?.completed ? <CheckCircle2 className="h-4 w-4" /> : c.no}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[13.5px] font-semibold text-ink">{c.title}</p>
                          {hasLesson && (
                            <span className="hidden shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand sm:inline-flex">
                              <PlayCircle className="h-2.5 w-2.5" /> lesson
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{c.summary}</p>
                      </div>

                      <div className="hidden w-28 shrink-0 sm:block">
                        <div className="flex items-center justify-between text-[10px] text-muted">
                          <span>mastery</span>
                          <span className="font-semibold text-ink-soft">{mastery}%</span>
                        </div>
                        <Progress value={mastery} className="mt-1" tone={mastery >= 70 ? "brand" : mastery >= 40 ? "ochre" : "rose"} />
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-[10.5px] text-muted">
                        <span className="rounded-md bg-paper-deep px-1.5 py-0.5 font-semibold text-ink-soft">{c.marks}m</span>
                        <span className="hidden items-center gap-0.5 sm:flex"><Clock className="h-3 w-3" />{c.minutes}m</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-3">
          <Card className="p-4">
            <p className="eyebrow">Exam pattern</p>
            <h3 className="mt-1 font-display text-base font-semibold text-ink">{subject.marks.theory} marks · {subject.durationMinutes / 60} hours</h3>
            <div className="mt-3 space-y-2">
              {subject.pattern.map((p) => (
                <div key={p.section} className="rounded-lg border border-line bg-paper/50 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11.5px] font-semibold text-ink">{p.section}</p>
                    <span className="text-[10.5px] font-bold text-brand">{p.marks}m</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{p.detail}</p>
                </div>
              ))}
              {subject.marks.practical ? (
                <p className="text-[10.5px] text-muted">Practical / internal: {subject.marks.practical} marks</p>
              ) : (
                <p className="text-[10.5px] text-muted">Internal assessment: {subject.marks.internal ?? 20} marks</p>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <p className="eyebrow">Skills assessed</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {subject.skills.map((s) => (
                <span key={s} className="chip">{s}</span>
              ))}
            </div>
          </Card>

          <Card className="border-brand/15 bg-brand-soft/40 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
              <BookOpen className="h-3.5 w-3.5" /> Study order
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">
              Chapters are ordered for the board paper, not the textbook. Start with the highest-mark unit you haven&apos;t touched.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
