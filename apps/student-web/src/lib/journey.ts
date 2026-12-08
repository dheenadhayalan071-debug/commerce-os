import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import type { ChapterStat } from "./analytics";
import { clamp } from "./utils";

/**
 * The learning path shown on the home screen.
 *
 * A unit is one subject; a node is one chapter ordered by marks, because the first thing a
 * student should meet is the chapter that pays the most. Nothing is really locked — the app
 * never hides content — so the third state is "next", not "locked": muted, still tappable.
 */

export type JourneyNodeState = "done" | "current" | "next";

export interface JourneyNode {
  chapterId: string;
  title: string;
  marks: number;
  minutes: number;
  state: JourneyNodeState;
  accuracy: number;
  attempts: number;
}

export interface JourneyUnit {
  code: string;
  name: string;
  short: string;
  accent: "brand" | "ochre" | "plum" | "sky" | "rose";
  masteryPct: number;
  doneCount: number;
  totalChapters: number;
  nodes: JourneyNode[];
}

export interface JourneyOptions {
  /** Nodes shown per unit (the highest-mark chapters). */
  perUnit?: number;
  /** Units shown; the rest are reachable through "All subjects". */
  maxUnits?: number;
}

export function buildJourney(
  stats: Record<string, ChapterStat>,
  subjectCodes: string[],
  opts: JourneyOptions = {}
): JourneyUnit[] {
  const perUnit = clamp(opts.perUnit ?? 4, 2, 8);
  const maxUnits = clamp(opts.maxUnits ?? 3, 1, 9);
  const codes = (subjectCodes.length ? subjectCodes : SUBJECTS.map((s) => s.code)).filter((c) => SUBJECT_BY_CODE[c]);

  const units = codes.map((code) => {
    const meta = SUBJECT_BY_CODE[code];
    const chapters = CHAPTERS.filter((c) => c.subject === code);
    const ordered = [...chapters].sort((a, b) => b.marks - a.marks || a.no - b.no);
    const shown = ordered.slice(0, perUnit);
    const mastery =
      chapters.length === 0
        ? 0
        : Math.round(chapters.reduce((s, c) => s + (stats[c.id]?.mastery ?? 0), 0) / chapters.length);

    let currentAssigned = false;
    const nodes: JourneyNode[] = shown.map((chapter) => {
      const stat = stats[chapter.id];
      const done = Boolean(stat?.completed);
      let state: JourneyNodeState = "next";
      if (done) state = "done";
      else if (!currentAssigned) {
        state = "current";
        currentAssigned = true;
      }
      return {
        chapterId: chapter.id,
        title: chapter.title,
        marks: chapter.marks,
        minutes: chapter.minutes,
        state,
        accuracy: stat?.accuracy ?? 0,
        attempts: stat?.attempts ?? 0,
      };
    });

    return {
      code,
      name: meta.name,
      short: meta.short,
      accent: meta.accent,
      masteryPct: mastery,
      doneCount: chapters.filter((c) => stats[c.id]?.completed).length,
      totalChapters: chapters.length,
      nodes,
    };
  });

  // Weakest subject first: the path should start where the marks are cheapest to win.
  return units.sort((a, b) => a.masteryPct - b.masteryPct).slice(0, maxUnits);
}

export function journeyProgress(units: JourneyUnit[]) {
  const total = units.reduce((s, u) => s + u.totalChapters, 0);
  const done = units.reduce((s, u) => s + u.doneCount, 0);
  const nodes = units.flatMap((u) => u.nodes);
  const current = nodes.find((n) => n.state === "current") ?? nodes.find((n) => n.state === "next") ?? null;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0, currentNode: current };
}
