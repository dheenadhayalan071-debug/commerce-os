import type { Chapter, Lesson, Question, SubjectCode } from "@/content/types";

/**
 * A chapter compiles into an explainer — a deterministic list of scenes.
 *
 * Nothing here calls a model or a server. Every sentence is a sentence the chapter
 * already contains, re-arranged for the ear. That is the whole safety argument: the
 * video cannot state a fact the curriculum data does not already state, and fixing a
 * fact in the data fixes it in every video at once.
 */

export type SceneKind =
  | "open"
  | "weight"
  | "idea"
  | "mechanism"
  | "formula"
  | "example"
  | "trap"
  | "recap";

export interface Scene {
  kind: SceneKind;
  /** Small label above the headline, e.g. "Key idea". */
  eyebrow: string;
  /** The one thing on screen. Wrapped by the renderer. */
  headline: string;
  /** Spoken and captioned, one line per beat. */
  lines: string[];
  /** Numbered or bulleted items revealed inside the scene. */
  items?: string[];
  seconds: number;
}

export interface ExplainerScript {
  chapterId: string;
  chapterNo: number;
  title: string;
  subject: SubjectCode;
  subjectName: string;
  accent: string;
  scenes: Scene[];
  duration: number;
  wordCount: number;
}

/** Speech lands around 2.5 words a second at the pace a student can follow. */
const WORDS_PER_SECOND = 2.5;
const MIN_SCENE = 4.5;

const accentHex: Record<string, string> = {
  brand: "#0b5d46",
  ochre: "#b57a1d",
  plum: "#6d3b8b",
  sky: "#1f6fb2",
  rose: "#a8435a",
};

function words(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function timed(scene: Omit<Scene, "seconds">): Scene {
  const spoken = scene.lines.join(" ");
  const seconds = Math.max(MIN_SCENE, Math.round((words(spoken) / WORDS_PER_SECOND) * 10) / 10);
  return { ...scene, seconds };
}

/** One sentence of an answer, clipped at a word boundary — a video cannot scroll. */
function firstSentences(text: string, limit = 220) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  return (stop > 80 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, "") + "…").trim();
}

export function compileExplainer(
  chapter: Chapter,
  opts: {
    lesson?: Lesson | null;
    question?: Question | null;
    subjectName?: string;
    accent?: string;
  } = {}
): ExplainerScript {
  const scenes: Scene[] = [];
  const points = chapter.keyPoints.filter((p) => p.trim().length > 0);

  scenes.push(
    timed({
      kind: "open",
      eyebrow: `Chapter ${chapter.no} · ${opts.subjectName ?? chapter.subject}`,
      headline: chapter.title,
      lines: [chapter.summary],
    })
  );

  scenes.push(
    timed({
      kind: "weight",
      eyebrow: "What it costs you",
      headline: `${chapter.marks} marks`,
      lines: [
        `This chapter carries about ${chapter.marks} marks in the board paper.`,
        `Plan roughly ${chapter.minutes} minutes of study, and ${points.length} ideas you must be able to state.`,
      ],
      items: [`${chapter.marks} marks`, `${chapter.minutes} min`, `${points.length} key points`],
    })
  );

  if (points[0]) {
    scenes.push(
      timed({
        kind: "idea",
        eyebrow: "The one idea",
        headline: points[0],
        lines: [
          `If you remember one thing from this chapter, make it this: ${points[0]}`,
        ],
      })
    );
  }

  const mechanism = points.slice(1, 4);
  if (mechanism.length >= 2) {
    scenes.push(
      timed({
        kind: "mechanism",
        eyebrow: "How it works",
        headline: "Three steps, in order",
        lines: mechanism.map((p) => p),
        items: mechanism,
      })
    );
  }

  if (chapter.formulas?.length) {
    const formulas = chapter.formulas.slice(0, 2);
    scenes.push(
      timed({
        kind: "formula",
        eyebrow: "Say it in symbols",
        headline: formulas[0].label,
        lines: [
          ...formulas.map((f) => `${f.label}: ${f.expr}`),
          "Write the formula, then substitute. Examiners give method marks before totals.",
        ],
        items: formulas.map((f) => `${f.label} — ${f.expr}`),
      })
    );
  }

  if (opts.question) {
    const q = opts.question;
    const target = q.options?.length ? q.options[q.correctIndex ?? 0] ?? q.answer : q.answer;
    scenes.push(
      timed({
        kind: "example",
        eyebrow: "Worked example",
        headline: firstSentences(q.prompt, 160),
        lines: [
          `Here is a question you will actually meet: ${firstSentences(q.prompt, 180)}`,
          `The answer: ${firstSentences(target, 160)}`,
        ],
        items: [q.type.toUpperCase(), `${q.marks} marks`],
      })
    );
  }

  if (chapter.traps?.length) {
    scenes.push(
      timed({
        kind: "trap",
        eyebrow: "Where marks are lost",
        headline: "The examiner is watching this line",
        lines: chapter.traps.slice(0, 2),
        items: chapter.traps.slice(0, 3),
      })
    );
  }

  if (points.length) {
    const recap = points.slice(0, 5);
    scenes.push(
      timed({
        kind: "recap",
        eyebrow: "Before you close this",
        headline: "Can you say all of it from memory?",
        lines: recap,
        items: recap,
      })
    );
  }

  const duration = Math.round(scenes.reduce((sum, s) => sum + s.seconds, 0) * 10) / 10;
  const wordCount = scenes.reduce((sum, s) => sum + words(s.lines.join(" ")), 0);

  return {
    chapterId: chapter.id,
    chapterNo: chapter.no,
    title: chapter.title,
    subject: chapter.subject,
    subjectName: opts.subjectName ?? chapter.subject,
    accent: accentHex[opts.accent ?? "brand"] ?? accentHex.brand,
    scenes,
    duration,
    wordCount,
  };
}

/** Where the playhead is, as a scene index plus how far through that scene. */
export function sceneAt(script: ExplainerScript, t: number) {
  let start = 0;
  for (let i = 0; i < script.scenes.length; i++) {
    const end = start + script.scenes[i].seconds;
    if (t < end || i === script.scenes.length - 1) {
      const within = Math.max(0, Math.min(1, (t - start) / script.scenes[i].seconds));
      return { index: i, scene: script.scenes[i], within, start };
    }
    start = end;
  }
  return { index: 0, scene: script.scenes[0], within: 0, start: 0 };
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
