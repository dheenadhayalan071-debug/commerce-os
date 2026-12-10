"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Brain,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Clapperboard,
  Loader2,
  NotebookPen,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { CHAPTERS } from "@/content/chapters";
import { lessonFor } from "@/content/lessons";
import { questionsForChapter } from "@/content/questions";
import { ALL_CARDS } from "@/content/flashcards";
import { Badge, Card, Progress, Ring } from "@/components/ui";
import { simForChapter } from "@/content/sims";
import { compileExplainer } from "@/lib/video/scenes";

import { cn } from "@/lib/utils";

const Markdown = dynamic(() => import("@/components/markdown"), {
  ssr: false,
  loading: () => <div className="h-24 animate-pulse rounded-xl bg-paper-deep/60" aria-hidden="true" />,
});

const Explainer = dynamic(() => import("@/components/video/Explainer"), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-xl bg-paper-deep/60" aria-hidden="true" />,
});

const SimHost = dynamic(() => import("@/components/sim/SimHost"), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse rounded-xl bg-paper-deep/60" aria-hidden="true" />,
});

type Tab = "lesson" | "video" | "simulate" | "points" | "formulas" | "notes" | "practice";

export default function ChapterPage() {
  const params = useParams<{ subject: string; chapter: string }>();
  const router = useRouter();
  const code = (params?.subject ?? "").toUpperCase();
  const chapterId = params?.chapter ?? "";
  const chapter = CHAPTERS.find((c) => c.id === chapterId);
  const subject = SUBJECT_BY_CODE[code];
  const {
    stats,
    lessonState,
    notes,
    saveNote,
    toggleLessonComplete,
    toggleBookmark,
    markOpened,
    cards,
  } = useStudent();
  const [tab, setTab] = useState<Tab>("lesson");
  const [noteDraft, setNoteDraft] = useState("");
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "video" || requested === "simulate") setTab(requested);
  }, []);
  const [noteStatus, setNoteStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lesson = chapter ? lessonFor(chapter.id) : null;
  const siblings = useMemo(() => CHAPTERS.filter((c) => c.subject === code).sort((a, b) => a.no - b.no), [code]);
  const idx = siblings.findIndex((c) => c.id === chapterId);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const stat = chapter ? stats[chapter.id] : null;
  const state = chapter ? lessonState[chapter.id] : null;
  const questions = chapter ? questionsForChapter(chapter.id) : [];
  const chapterCards = chapter ? ALL_CARDS.filter((c) => c.chapterId === chapter.id) : [];

  useEffect(() => {
    if (chapter) markOpened(chapter.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  useEffect(() => {
    setNoteDraft(notes[chapterId] ?? "");
  }, [chapterId, notes[chapterId]]);

  const onNoteChange = (v: string) => {
    setNoteDraft(v);
    setNoteStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveNote(chapterId, v);
      setNoteStatus("saved");
      setTimeout(() => setNoteStatus("idle"), 1800);
    }, 900);
  };

  // Compiled once per chapter — the player restarts its clock whenever this identity
  // changes, so a fresh object on every render would be a permanent re-render loop.
  const script = useMemo(() => {
    if (!chapter) return null;
    const meta = SUBJECT_BY_CODE[chapter.subject];
    return compileExplainer(chapter, {
      lesson: lessonFor(chapter.id),
      question: questionsForChapter(chapter.id)[0] ?? null,
      subjectName: meta?.name,
      accent: meta?.accent,
    });
  }, [chapter]);

  if (!chapter || !subject) {
    return (
      <Card className="p-8 text-center">
        <p className="font-display text-lg font-semibold text-ink">Chapter not found</p>
        <Link href="/learn" className="btn-primary mt-4 inline-flex">Back to library</Link>
      </Card>
    );
  }

  const askTutor = (prompt: string) => {
    sessionStorage.setItem("artha.tutor.seed", JSON.stringify({ chapterId: chapter.id, prompt }));
    router.push("/tutor");
  };

  const sim = chapter ? simForChapter(chapter.id) : null;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "lesson", label: "Lesson" },
    { id: "video", label: "Video" },
    ...(sim ? [{ id: "simulate" as Tab, label: "Simulate" }] : []),
    { id: "points", label: "Key points" },
    { id: "formulas", label: "Formulas", count: chapter.formulas?.length },
    { id: "notes", label: "My notes" },
    { id: "practice", label: "Practice", count: questions.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted">
        <Link href="/learn" className="hover:text-ink">Library</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/learn/${code.toLowerCase()}`} className="hover:text-ink">{subject.name}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink-soft">Chapter {chapter.no}</span>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Card className="min-w-0 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">{subject.short} · Ch {chapter.no}</Badge>
                  <Badge tone="muted">{chapter.marks} marks</Badge>
                  <Badge tone="ink"><Clock className="h-3 w-3" /> {chapter.minutes} min</Badge>
                  {state?.completed && <Badge tone="brand" dot>completed</Badge>}
                </div>
                <h1 className="mt-2.5 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink sm:text-[30px]">{chapter.title}</h1>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{chapter.summary}</p>
                {lesson && <p className="mt-2 text-[10.5px] text-muted">{lesson.provenance}</p>}
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => toggleBookmark(chapter.id)}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl border transition",
                    state?.bookmarked ? "border-ochre/30 bg-ochre-soft text-ochre" : "border-line bg-surface text-muted hover:text-ink"
                  )}
                  aria-label="Bookmark"
                  title="Save to revision list"
                >
                  <Bookmark className={cn("h-4 w-4", state?.bookmarked && "fill-current")} />
                </button>
                <button
                  onClick={() => toggleLessonComplete(chapter.id)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[11.5px] font-bold transition",
                    state?.completed ? "bg-brand text-paper hover:bg-brand-600" : "border border-line bg-surface text-ink hover:border-brand/40"
                  )}
                >
                  {state?.completed ? <Check className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                  {state?.completed ? "Completed" : "Mark complete"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
              <button onClick={() => askTutor(`Explain ${chapter.title} for the CBSE board exam with the exact format, two worked examples and the traps examiners set.`)} className="btn-primary !py-2 text-[11.5px]">
                <Sparkles className="h-3.5 w-3.5" /> Ask AI tutor
              </button>
              <button onClick={() => askTutor(`Give me 3 likely board questions on ${chapter.title} with a one-line hint for each.`)} className="btn-secondary !py-2 text-[11.5px]">
                <FileText className="h-3.5 w-3.5" /> Predict questions
              </button>
              <div className="mlauto ml-auto flex items-center gap-1.5">
                {prev && (
                  <Link href={`/learn/${code.toLowerCase()}/${prev.id}`} className="rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] font-semibold text-ink-soft hover:border-brand/40">
                    ← Ch {prev.no}
                  </Link>
                )}
                {next && (
                  <Link href={`/learn/${code.toLowerCase()}/${next.id}`} className="rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] font-semibold text-ink-soft hover:border-brand/40">
                    Ch {next.no} →
                  </Link>
                )}
              </div>
            </div>
          </Card>

          <div className="flex w-full max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-paper-deep/50 p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition",
                  tab === t.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                )}
              >
                {t.label}
                {typeof t.count === "number" && t.count > 0 && <span className="ml-1 text-[10px] text-muted">{t.count}</span>}
              </button>
            ))}
          </div>

          <Card className="min-w-0 p-5 sm:p-7">
            {tab === "lesson" &&
              (lesson ? (
                <Markdown>{lesson.markdown}</Markdown>
              ) : (
                <div>
                  <p className="eyebrow">Chapter brief</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-ink">Deep-dive notes are being written</h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                    This chapter&apos;s full lesson isn&apos;t published yet — but the exam-critical skeleton, key points and practice set are live. Use the AI tutor for a board-ready walkthrough in the meantime.
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {chapter.keyPoints.map((p, i) => (
                      <div key={p} className="rounded-xl border border-line bg-paper/60 p-3">
                        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                          <span className="flex h-4 w-4 items-center justify-center rounded bg-brand text-[9px] text-paper">{i + 1}</span>
                          Value point
                        </p>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">{p}</p>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => askTutor(`Write a board-ready lesson on ${chapter.title}. Include the format/definitions, a worked example, and 3 examiner traps.`)} className="btn-primary mt-4 !py-2 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> Generate deep-dive with AI
                  </button>
                </div>
              ))}

            {tab === "points" && (
              <div>
                <p className="eyebrow">What earns marks</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-ink">Key value points</h2>
                <ol className="mt-4 space-y-2.5">
                  {chapter.keyPoints.map((p, i) => (
                    <li key={p} className="flex gap-3 rounded-xl border border-line bg-paper/40 p-3.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand text-[11px] font-bold text-paper">{i + 1}</span>
                      <p className="text-[13px] leading-relaxed text-ink-soft">{p}</p>
                    </li>
                  ))}
                </ol>
                {chapter.traps?.length ? (
                  <div className="mt-5 rounded-xl border border-rose/20 bg-rose-soft/50 p-4">
                    <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-rose">
                      <TriangleAlert className="h-3.5 w-3.5" /> Examiner traps
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {chapter.traps.map((t) => (
                        <li key={t} className="text-[12.5px] leading-relaxed text-rose/90">• {t}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}

            {tab === "formulas" && (
              <div>
                <p className="eyebrow">Formula sheet</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-ink">Everything this chapter needs</h2>
                {chapter.formulas?.length ? (
                  <div className="mt-4 overflow-hidden rounded-xl border border-line">
                    <table className="w-full text-left text-[12.5px]">
                      <thead className="bg-paper-deep/70 text-[10.5px] uppercase tracking-wider text-muted">
                        <tr>
                          <th className="px-4 py-2.5">Concept</th>
                          <th className="px-4 py-2.5">Formula / rule</th>
                        </tr>
                      </thead>
                      <tbody>
                        {chapter.formulas.map((f) => (
                          <tr key={f.label} className="border-t border-line-soft">
                            <td className="px-4 py-3 font-semibold text-ink">{f.label}</td>
                            <td className="px-4 py-3 font-mono text-[11.5px] text-ink-soft">{f.expr}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12px] text-muted">
                    This chapter is concept-led — no formulas to memorise. Focus on definitions, distinctions and examples.
                  </p>
                )}
                {chapterCards.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft/50 p-4">
                    <p className="text-[12px] text-ink-soft">
                      <strong className="text-ink">{chapterCards.length} flashcards</strong> cover these — {cards ? chapterCards.filter((c) => !cards[c.id]).length : chapterCards.length} new.
                    </p>
                    <Link href="/practice?mode=flashcards" className="btn-secondary !py-2 text-[11.5px]">
                      <Brain className="h-3.5 w-3.5" /> Review deck
                    </Link>
                  </div>
                )}
              </div>
            )}

            {tab === "notes" && (
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="eyebrow">Your annotated notebook</p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-ink">Chapter notes</h2>
                  </div>
                  <span className="text-[10.5px] text-muted">{noteStatus === "saving" ? "Saving…" : noteStatus === "saved" ? "Saved ✓" : "Autosaves"}</span>
                </div>
                <textarea
                  value={noteDraft}
                  onChange={(e) => onNoteChange(e.target.value)}
                  placeholder="Write the format in your own words, note the step you keep missing, or paste a question you want to revisit…"
                  className="mt-3 min-h-[280px] w-full resize-y rounded-xl border border-line bg-paper/40 px-4 py-3 text-[13px] leading-relaxed text-ink outline-none focus:border-brand-500"
                />
                <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-muted">
                  <NotebookPen className="h-3 w-3" /> Notes appear in your revision list and can be exported from Settings.
                </p>
              </div>
            )}

            {tab === "video" &&
              (script ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <Clapperboard className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <div>
                      <p className="eyebrow">Explainer</p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-soft">
                        Built from this chapter&apos;s own key points, formulas and traps — so it can be checked
                        against the page beside you. Edit the chapter and the video is corrected.
                      </p>
                    </div>
                  </div>
                  <Explainer script={script} />
                </div>
              ) : (
                <p className="text-[12.5px] text-muted">This chapter does not compile into an explainer.</p>
              ))}

            {tab === "simulate" && sim && <SimHost sim={sim} />}

            {tab === "practice" && (
              <div>
                <p className="eyebrow">Check understanding</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-ink">{questions.length} board-style questions</h2>
                <div className="mt-4 space-y-2">
                  {questions.map((q) => (
                    <div key={q.id} className="rounded-xl border border-line bg-paper/40 p-4">
                      <div className="flex items-center gap-1.5">
                        <Badge tone={q.type === "mcq" ? "sky" : "ochre"}>{q.type === "mcq" ? "MCQ" : `${q.marks} marks`}</Badge>
                        <Badge tone="muted">{q.difficulty}</Badge>
                        <span className="ml-auto text-[10px] text-muted">{q.source}</span>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink">{q.prompt}</p>
                    </div>
                  ))}
                  {questions.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12px] text-muted">No bank questions yet for this chapter — ask the tutor to generate a set.</p>}
                </div>
                <div className="mt-4 flex gap-2">
                  <Link href={`/practice?chapter=${chapter.id}`} className="btn-primary !py-2 text-xs">
                    Start practice <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button onClick={() => askTutor(`Create 5 exam-style questions on ${chapter.title} with marking guidance.`)} className="btn-secondary !py-2 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> Generate more
                  </button>
                </div>
              </div>
            )}
          </Card>

          <div className="flex items-center justify-between gap-2">
            {prev ? (
              <Link href={`/learn/${code.toLowerCase()}/${prev.id}`} className="group flex min-w-0 items-center gap-2 text-left">
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted group-hover:text-brand" />
                <span className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">Previous</span>
                  <span className="block truncate text-[12px] font-medium text-ink-soft group-hover:text-ink">{prev.title}</span>
                </span>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`/learn/${code.toLowerCase()}/${next.id}`} className="group flex min-w-0 items-center gap-2 text-right">
                <span className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">Next</span>
                  <span className="block truncate text-[12px] font-medium text-ink-soft group-hover:text-ink">{next.title}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted group-hover:text-brand" />
              </Link>
            ) : <span />}
          </div>
        </div>

        <aside className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Mastery</p>
              <span className="text-[10px] text-muted">{stat?.attempts ?? 0} attempts</span>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <Ring value={stat?.mastery ?? 0} size={82} stroke={8} sublabel="score" />
              <div className="space-y-1.5 text-[11px]">
                <p className="text-muted">Accuracy <span className="font-semibold text-ink">{stat?.accuracy ?? 0}%</span></p>
                <p className="text-muted">Lesson <span className="font-semibold text-ink">{state?.completed ? "read" : "unread"}</span></p>
                <p className="text-muted">Cards due <span className="font-semibold text-ink">{stat?.dueCards ?? 0}</span></p>
                <Progress value={stat?.mastery ?? 0} className="mt-1" tone={(stat?.mastery ?? 0) >= 70 ? "brand" : "ochre"} />
              </div>
            </div>
            {stat?.lastAttempt && (
              <p className="mt-3 border-t border-line-soft pt-2 text-[10.5px] text-muted">
                Last practised {new Date(stat.lastAttempt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </p>
            )}
          </Card>

          <Card className="border-brand/15 bg-brand-soft/30 p-4">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand">
              <Sparkles className="h-3.5 w-3.5" /> Tutor shortcuts
            </p>
            <div className="mt-2 space-y-1.5">
              {[
                "Explain like I'm revising at 11 pm",
                "Show the working note format",
                "Quiz me with 5 rapid questions",
              ].map((p) => (
                <button
                  key={p}
                  onClick={() => askTutor(`${p}. Chapter: ${chapter.title}.`)}
                  className="w-full rounded-lg border border-brand/15 bg-surface/80 px-2.5 py-2 text-left text-[11px] font-medium text-ink-soft hover:border-brand/40 hover:text-ink"
                >
                  {p}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <p className="eyebrow">Official sources</p>
            <div className="mt-2 space-y-1.5">
              <a href={subject.papers.syllabus} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-1 py-1.5 text-[11.5px] font-medium text-ink-soft hover:text-brand">
                <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> CBSE syllabus</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a href={subject.papers.ncert} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-1 py-1.5 text-[11.5px] font-medium text-ink-soft hover:text-brand">
                <span className="flex items-center gap-1.5"><ExternalLink className="h-3.5 w-3.5" /> NCERT chapter</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a href={subject.papers.sqp} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-1 py-1.5 text-[11.5px] font-medium text-ink-soft hover:text-brand">
                <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> SQP 2026–27</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </Card>

          {noteStatus === "saving" && (
            <p className="flex items-center gap-1.5 px-1 text-[10.5px] text-muted"><Loader2 className="h-3 w-3 animate-spin" /> Saving note…</p>
          )}
        </aside>
      </div>
    </div>
  );
}
