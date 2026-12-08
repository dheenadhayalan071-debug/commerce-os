"use client";

import Link from "next/link";
import { Check, Play } from "lucide-react";
import type { JourneyNode, JourneyUnit } from "@/lib/journey";
import { cn } from "@/lib/utils";

/**
 * The path. One rail per subject, chapters as stops, the next stop glowing.
 *
 * Deliberately not a maze: on a 360 px screen the only thing that matters is "what is the
 * next thing I do", so the rail is vertical, the type is large and the target is 56 px.
 */

function NodeDot({ node }: { node: JourneyNode }) {
  return (
    <span
      className={cn(
        "relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold transition",
        node.state === "done" && "border-brand bg-brand text-paper",
        node.state === "current" && "journey-pulse border-brand bg-brand text-paper",
        node.state === "next" && "border-dashed border-line bg-paper-deep text-muted"
      )}
      aria-hidden="true"
    >
      {node.state === "done" ? <Check className="h-5 w-5" /> : node.state === "current" ? <Play className="h-5 w-5" /> : node.marks}
    </span>
  );
}

function NodeRow({ node, subject }: { node: JourneyNode; subject: string }) {
  const href = `/learn/${subject.toLowerCase()}/${node.chapterId}`;
  const stateWord = node.state === "done" ? "Completed" : node.state === "current" ? "Start here" : "Next up";

  return (
    <li className="relative flex items-center gap-3">
      <NodeDot node={node} />
      <Link
        href={href}
        className={cn(
          "group min-w-0 flex-1 rounded-xl border p-3 transition",
          node.state === "current"
            ? "border-brand/35 bg-brand-soft/45 hover:border-brand/60"
            : "border-line bg-surface hover:border-brand/25 hover:bg-paper-deep/40"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-snug text-ink">{node.title}</p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              {node.marks} marks · ~{node.minutes} min
              {node.attempts > 0 ? ` · ${node.accuracy}% accuracy` : ""}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em]",
              node.state === "current" ? "bg-brand text-paper" : node.state === "done" ? "bg-brand-soft text-brand" : "bg-paper-deep text-muted"
            )}
          >
            {stateWord}
          </span>
        </div>
      </Link>
    </li>
  );
}

export function JourneyPath({ units }: { units: JourneyUnit[] }) {
  if (!units.length) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-surface p-4 text-[12.5px] text-muted">
        Pick your subjects in Settings and your path appears here.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {units.map((unit) => (
        <section key={unit.code} aria-label={`${unit.name} path`} className="rounded-2xl border border-line bg-surface p-4">
          <header className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-semibold text-ink">{unit.name}</p>
              <p className="text-[10.5px] text-muted">
                {unit.doneCount} of {unit.totalChapters} chapters · {unit.masteryPct}% mastery
              </p>
            </div>
            <Link
              href={`/learn/${unit.code.toLowerCase()}`}
              className="inline-flex min-h-6 shrink-0 items-center text-[11px] font-semibold text-brand hover:underline"
            >
              All chapters
            </Link>
          </header>

          <ol className="relative mt-3 space-y-2.5">
            <span aria-hidden="true" className="absolute bottom-6 left-7 top-6 border-l-2 border-dashed border-line" />
            {unit.nodes.map((node) => (
              <NodeRow key={node.chapterId} node={node} subject={unit.code} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
