"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clapperboard, Play, Search, Wand2 } from "lucide-react";
import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { lessonFor } from "@/content/lessons";
import { SIM_BY_CHAPTER } from "@/content/sims";
import { compileExplainer, formatDuration } from "@/lib/video/scenes";
import { Card, SectionHeader } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Every chapter compiles into a short explainer. This page is the shelf: what exists,
 * how long it runs, and where to watch it. Nothing here is generated ahead of time —
 * the duration is computed from the same compiler the player uses.
 */
export default function StudioPage() {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string>("ALL");

  const films = useMemo(
    () =>
      CHAPTERS.map((chapter) => {
        const s = SUBJECT_BY_CODE[chapter.subject];
        const script = compileExplainer(chapter, {
          lesson: lessonFor(chapter.id),
          subjectName: s?.name,
          accent: s?.accent,
        });
        return {
          chapter,
          duration: script.duration,
          scenes: script.scenes.length,
          subjectName: s?.short ?? chapter.subject,
          accent: s?.accent ?? "brand",
          sim: SIM_BY_CHAPTER[chapter.id] ?? null,
        };
      }),
    []
  );

  const filtered = films.filter((f) => {
    const matchSubject = subject === "ALL" || f.chapter.subject === subject;
    const q = query.trim().toLowerCase();
    const matchQuery = !q || f.chapter.title.toLowerCase().includes(q) || f.chapter.summary.toLowerCase().includes(q);
    return matchSubject && matchQuery;
  });

  const totalMinutes = Math.round(films.reduce((sum, f) => sum + f.duration, 0) / 60);

  return (
    <div className="space-y-4">
      <SectionHeader
        eyebrow="Explainer studio"
        title="Every chapter, as a film"
        subtitle={`${films.length} explainers · about ${totalMinutes} minutes in total · built from the chapter text, not a model`}
      />

      <Card className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chapters…"
              className="w-full bg-transparent text-[12px] text-ink outline-none placeholder:text-muted"
              aria-label="Search chapters"
            />
          </label>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            <button
              onClick={() => setSubject("ALL")}
              className={cn(
                "shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition",
                subject === "ALL" ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted"
              )}
            >
              All
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.code}
                onClick={() => setSubject(s.code)}
                className={cn(
                  "shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition",
                  subject === s.code ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted"
                )}
              >
                {s.short}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ chapter, duration, scenes, subjectName, sim }) => (
          <Card key={chapter.id} className="flex flex-col p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">
                  {subjectName} · Ch {chapter.no}
                </p>
                <h2 className="mt-0.5 line-clamp-2 text-[12.5px] font-semibold leading-snug text-ink">{chapter.title}</h2>
              </div>
              <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-muted">
                {formatDuration(duration)}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-muted">{chapter.summary}</p>
            <div className="mt-auto flex items-center gap-1.5 pt-2.5">
              <Link
                href={`/learn/${chapter.subject.toLowerCase()}/${chapter.id}?tab=video`}
                className="inline-flex items-center gap-1 rounded-lg bg-brand px-2 py-1 text-[10.5px] font-semibold text-paper hover:bg-brand-deep"
              >
                <Play className="h-2.5 w-2.5" />
                Watch
              </Link>
              {sim && (
                <Link
                  href={`/learn/${chapter.subject.toLowerCase()}/${chapter.id}?tab=simulate`}
                  className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[10.5px] font-semibold text-ink-soft hover:border-brand/40"
                >
                  <Wand2 className="h-2.5 w-2.5" />
                  Simulate
                </Link>
              )}
              <span className="ml-auto text-[9.5px] text-muted">{scenes} scenes</span>
            </div>
          </Card>
        ))}
      </div>

      {!filtered.length && (
        <Card className="p-6 text-center">
          <Clapperboard className="mx-auto h-5 w-5 text-muted" />
          <p className="mt-2 text-[12.5px] font-semibold text-ink">Nothing matches that search.</p>
          <p className="mt-1 text-[11.5px] text-muted">Try a subject chip, or clear the search.</p>
        </Card>
      )}
    </div>
  );
}
