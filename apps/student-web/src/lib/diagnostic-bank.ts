import { DIAGNOSTIC_ITEMS } from "@/content/diagnostic";
import { SUBJECTS } from "@/content/subjects";
import type { SubjectCode } from "@/content/types";
import { blueprintFor, type DiagnosticItem, type DiagnosticSkill } from "./diagnostic";

/** Sample selection only — kept out of `lib/diagnostic` so the dashboard never ships the bank. */

export interface DiagnosticPaper {
  items: DiagnosticItem[];
  subjects: SubjectCode[];
  sections: number;
  perSubject: number;
  estimatedMinutes: number;
  seed: number;
  /** Subjects in the student's selection that the bank cannot cover yet (should be empty). */
  uncovered: SubjectCode[];
}

/** Small deterministic PRNG so a retake with the same seed shows the same paper. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKILL_SETS: Record<number, DiagnosticSkill[]> = {
  3: ["recall", "application", "analysis"],
  4: ["recall", "concept", "application", "analysis"],
  5: ["recall", "concept", "application", "application", "analysis"],
};

export function buildDiagnosticPaper(opts: {
  subjects: string[];
  seed?: number;
  /** "quick" keeps three items per subject (~12 min), "full" takes five (~22 min). */
  mode?: "quick" | "full";
}): DiagnosticPaper {
  const selected = SUBJECTS.map((s) => s.code).filter((code) => opts.subjects.length === 0 || opts.subjects.includes(code));
  const seed = opts.seed ?? 20262027;
  const rand = mulberry32(seed);
  const mode = opts.mode ?? "full";

  const bySubject = new Map<SubjectCode, DiagnosticItem[]>();
  for (const item of DIAGNOSTIC_ITEMS) {
    const list = bySubject.get(item.subject) ?? [];
    list.push(item);
    bySubject.set(item.subject, list);
  }

  const uncovered: SubjectCode[] = [];
  const items: DiagnosticItem[] = [];
  const perSubject = mode === "quick" ? 3 : selected.length > 6 ? 4 : 5;
  const skills = SKILL_SETS[perSubject] ?? SKILL_SETS[5];

  for (const code of selected) {
    const pool = bySubject.get(code) ?? [];
    if (pool.length === 0) {
      uncovered.push(code);
      continue;
    }
    const used = new Set<string>();
    for (const skill of skills) {
      const candidates = pool.filter((i) => i.skill === skill && !used.has(i.id));
      // Fall back to any unused item so a thin pool never breaks the blueprint.
      const fallback = pool.filter((i) => !used.has(i.id));
      const from = candidates.length ? candidates : fallback;
      if (!from.length) break;
      const pick = from[Math.floor(rand() * from.length)];
      used.add(pick.id);
      items.push(pick);
    }
  }

  const estimatedMinutes = Math.max(8, Math.round(items.reduce((s, i) => s + Math.max(20, i.seconds), 0) / 60));

  return {
    items,
    subjects: selected.filter((c) => !uncovered.includes(c)),
    sections: 3,
    perSubject,
    estimatedMinutes,
    seed,
    uncovered,
  };
}

/** Blueprint metadata for the intro screen, without building a paper. */
export function blueprintCopy(subjectCount: number, mode: "quick" | "full") {
  const count = subjectCount || SUBJECTS.length;
  const { items, perSubject } = blueprintFor(count);
  const total = mode === "quick" ? count * 3 : items;
  return { total, perSubject, subjects: count };
}
