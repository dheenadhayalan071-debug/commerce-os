"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Brain, Check, CheckCircle2, Layers, RotateCcw, Sparkles, TriangleAlert, X } from "lucide-react";
import { useStudent } from "@/lib/store";
import { QUESTIONS } from "@/content/questions";
import { CHAPTERS, CHAPTERS_BY_ID } from "@/content/chapters";
import { SUBJECT_BY_CODE } from "@/content/subjects";
import { ALL_CARDS } from "@/content/flashcards";
import type { Question } from "@/content/types";
import { Badge, Card, EmptyState, Progress, Segmented } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "smart" | "chapter" | "subject" | "flashcards" | "mistakes";

export default function PracticePage() {
  const {
    attempts,
    recordAttempt,
    stats,
    dueCards,
    reviewFlashcard,
    cards,
    subjects,
    toast,
  } = useStudent();

  const [mode, setMode] = useState<Mode>("smart");
  const [params, setParams] = useState<{ chapter?: string; subject?: string }>({});
  const [queue, setQueue] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [answerText, setAnswerText] = useState("");
  const [aiFeedback, setAiFeedback] = useState<any>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [sessionLog, setSessionLog] = useState<{ correct: number; total: number; marks: number }>({ correct: 0, total: 0, marks: 0 });
  const startedAt = useRef(Date.now());
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const initial: { chapter?: string; subject?: string } = {};
    if (p.get("chapter")) initial.chapter = p.get("chapter") ?? undefined;
    if (p.get("subject")) initial.subject = p.get("subject") ?? undefined;
    if (p.get("mode") === "flashcards") setMode("flashcards");
    else if (p.get("chapter")) setMode("chapter");
    else if (p.get("subject")) setMode("subject");
    setParams(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const weakChapterIds = useMemo(
    () =>
      Object.values(stats)
        .filter((s) => s.attempts >= 1 && s.accuracy < 70)
        .sort((a, b) => a.accuracy - b.accuracy)
        .slice(0, 6)
        .map((s) => s.chapter.id),
    [stats]
  );

  const mistakeIds = useMemo(
    () => Array.from(new Set(attempts.filter((a) => a.is_correct === false).map((a) => a.question_key))),
    [attempts]
  );

  const buildQueue = (m: Mode, p: { chapter?: string; subject?: string }) => {
    let pool = QUESTIONS;
    if (m === "chapter" && p.chapter) pool = QUESTIONS.filter((q) => q.chapterId === p.chapter);
    else if (m === "subject" && p.subject) pool = QUESTIONS.filter((q) => q.subject === p.subject);
    else if (m === "mistakes") pool = QUESTIONS.filter((q) => mistakeIds.includes(q.id));
    else if (m === "smart") {
      const weakPool = QUESTIONS.filter((q) => weakChapterIds.includes(q.chapterId));
      const unattempted = QUESTIONS.filter((q) => !attempts.some((a) => a.question_key === q.id));
      pool = [...weakPool, ...unattempted];
      if (pool.length < 8) pool = QUESTIONS.filter((q) => subjects.includes(q.subject));
    }
    const mixed = [...pool].sort(() => Math.random() - 0.5);
    return mixed.slice(0, Math.min(12, mixed.length));
  };

  const start = (m: Mode = mode) => {
    const q = buildQueue(m, params);
    setQueue(q);
    setIndex(0);
    setSelected(null);
    setRevealed(false);
    setAnswerText("");
    setAiFeedback(null);
    setSessionLog({ correct: 0, total: 0, marks: 0 });
    startedAt.current = Date.now();
    setMode(m);
  };

  useEffect(() => {
    if (mode !== "flashcards") start(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, params.chapter, params.subject]);

  const current = queue[index];
  const finished = mode !== "flashcards" && queue.length > 0 && index >= queue.length;

  const submitMcq = async (optIndex: number) => {
    if (selected !== null || !current) return;
    setSelected(optIndex);
    const correct = optIndex === current.correctIndex;
    const seconds = Math.round((Date.now() - startedAt.current) / 1000);
    await recordAttempt(current, correct, correct ? current.marks : 0, seconds, current.options?.[optIndex]);
    setSessionLog((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1, marks: s.marks + (correct ? current.marks : 0) }));
  };

  const selfMark = async (level: "full" | "partial" | "missed") => {
    if (!current) return;
    const score = level === "full" ? current.marks : level === "partial" ? Math.round(current.marks * 0.5 * 2) / 2 : 0;
    const seconds = Math.round((Date.now() - startedAt.current) / 1000);
    await recordAttempt(current, level !== "missed", score, seconds, answerText);
    setSessionLog((s) => ({
      correct: s.correct + (level !== "missed" ? 1 : 0),
      total: s.total + 1,
      marks: s.marks + score,
    }));
    advance();
  };

  const evaluateWithAI = async () => {
    if (!current || !answerText.trim()) return;
    setAiBusy(true);
    setAiFeedback(null);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: current.prompt,
          modelAnswer: current.answer,
          studentAnswer: answerText,
          marks: current.marks,
          subject: SUBJECT_BY_CODE[current.subject].name,
          chapter: CHAPTERS_BY_ID[current.chapterId]?.title ?? "",
        }),
      });
      const data = await res.json();
      setAiFeedback(data);
      if (typeof data.score === "number") {
        const seconds = Math.round((Date.now() - startedAt.current) / 1000);
        await recordAttempt(current, data.score >= current.marks * 0.5, data.score, seconds, answerText);
        setSessionLog((s) => ({ correct: s.correct + (data.score >= current.marks * 0.5 ? 1 : 0), total: s.total + 1, marks: s.marks + data.score }));
      }
    } catch {
      toast("Evaluator unavailable — reveal the model answer and self-mark.", "error");
      setRevealed(true);
    } finally {
      setAiBusy(false);
    }
  };

  const advance = () => {
    setSelected(null);
    setRevealed(false);
    setAnswerText("");
    setAiFeedback(null);
    setIndex((i) => i + 1);
    startedAt.current = Date.now();
  };

  const due = dueCards;
  const cardPool: { card_key: string }[] = due.length
    ? due.map((c) => ({ card_key: c.card_key }))
    : ALL_CARDS.filter((c) => subjects.includes(c.subject)).slice(0, 12).map((c) => ({ card_key: c.id }));
  const activeCard = cardPool.length ? cardPool[cardIndex % cardPool.length] : null;
  const cardDef = activeCard ? ALL_CARDS.find((c) => c.id === activeCard.card_key) ?? null : null;

  const rate = async (rating: 0 | 1 | 2 | 3) => {
    if (!cardDef) return;
    await reviewFlashcard(cardDef.id, rating);
    setFlipped(false);
    setCardIndex((i) => i + 1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Practice engine</p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Drill the exact question types CBSE sets.</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            {QUESTIONS.length} board-style questions · instant marking · every attempt feeds your mastery map and revision deck.
          </p>
        </div>
        <Segmented
          value={mode}
          onChange={(m) => setMode(m)}
          items={[
            { id: "smart", label: "Smart drill" },
            { id: "chapter", label: params.chapter ? "This chapter" : "By chapter" },
            { id: "subject", label: params.subject ? SUBJECT_BY_CODE[params.subject]?.short ?? "Subject" : "By subject" },
            { id: "flashcards", label: "Flashcards" },
            { id: "mistakes", label: "Mistakes" },
          ]}
        />
      </div>

      {mode !== "flashcards" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card className="p-5 sm:p-6">
            {queue.length === 0 ? (
              <EmptyState
                icon={<Brain className="h-5 w-5" />}
                title="No questions in this filter yet"
                description="Pick another mode — chapter drills need a chapter, and mistakes unlock after your first attempt."
                action={<button onClick={() => setMode("smart")} className="btn-primary !py-2 text-xs">Start a smart drill</button>}
              />
            ) : finished ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-ink">Set complete</h2>
                <p className="mt-1 text-[13px] text-muted">
                  {sessionLog.correct}/{sessionLog.total} correct · {sessionLog.marks} marks earned
                </p>
                <div className="mx-auto mt-4 max-w-xs">
                  <Progress value={sessionLog.total ? (sessionLog.correct / sessionLog.total) * 100 : 0} />
                </div>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button onClick={() => start()} className="btn-primary !py-2 text-xs"><RotateCcw className="h-3.5 w-3.5" /> Another set</button>
                  <Link href="/analytics" className="btn-secondary !py-2 text-xs">See analysis <ArrowRight className="h-3.5 w-3.5" /></Link>
                </div>
              </div>
            ) : (
              current && (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{SUBJECT_BY_CODE[current.subject].short}</Badge>
                    <Badge tone="muted">{CHAPTERS_BY_ID[current.chapterId]?.title.slice(0, 42)}</Badge>
                    <Badge tone={current.type === "mcq" ? "sky" : "ochre"}>{current.type === "mcq" ? "MCQ · 1 mark" : `${current.marks} marks`}</Badge>
                    <span className="ml-auto text-[11px] font-semibold text-muted">
                      {index + 1} / {queue.length}
                    </span>
                  </div>
                  <Progress value={(index / queue.length) * 100} className="mt-3" />

                  <p className="mt-5 text-[15px] font-medium leading-relaxed text-ink">{current.prompt}</p>

                  {current.options ? (
                    <div className="mt-4 space-y-2">
                      {current.options.map((opt, i) => {
                        const isSelected = selected === i;
                        const isCorrect = i === current.correctIndex;
                        const show = selected !== null;
                        return (
                          <button
                            key={opt}
                            onClick={() => submitMcq(i)}
                            disabled={selected !== null}
                            className={cn(
                              "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13px] transition",
                              show && isCorrect
                                ? "border-brand bg-brand-soft/70 text-ink"
                                : show && isSelected && !isCorrect
                                ? "border-rose/40 bg-rose-soft/60 text-ink"
                                : "border-line bg-surface text-ink-soft hover:border-brand/30 hover:text-ink"
                            )}
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold",
                                show && isCorrect ? "border-brand bg-brand text-paper" : show && isSelected ? "border-rose bg-rose text-paper" : "border-line text-muted"
                              )}
                            >
                              {show && isCorrect ? <Check className="h-3 w-3" /> : show && isSelected ? <X className="h-3 w-3" /> : String.fromCharCode(65 + i)}
                            </span>
                            <span className="leading-relaxed">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-4">
                      <textarea
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                        placeholder="Write your answer the way you would in the board exam — points, working notes, then the conclusion."
                        className="min-h-[150px] w-full resize-y rounded-xl border border-line bg-paper/40 px-3.5 py-3 text-[13px] leading-relaxed text-ink outline-none focus:border-brand-500"
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button onClick={evaluateWithAI} disabled={aiBusy || !answerText.trim()} className="btn-primary !py-2 text-[11.5px]">
                          {aiBusy ? "Marking…" : "Check with AI examiner"} <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setRevealed(true)} className="btn-secondary !py-2 text-[11.5px]">
                          Reveal model answer
                        </button>
                      </div>
                    </div>
                  )}

                  {(selected !== null || revealed || aiFeedback) && (
                    <div className="mt-4 rounded-xl border border-line bg-paper/60 p-4">
                      {aiFeedback && (
                        <div className="mb-3 rounded-lg border border-brand/20 bg-brand-soft/50 p-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                            AI examiner · {aiFeedback.score}/{aiFeedback.max} ({aiFeedback.band})
                          </p>
                          {aiFeedback.feedback?.length > 0 && (
                            <ul className="mt-1.5 space-y-1">
                              {aiFeedback.feedback.map((f: string, i: number) => (
                                <li key={i} className="text-[12px] leading-relaxed text-ink-soft">• {f}</li>
                              ))}
                            </ul>
                          )}
                          {aiFeedback.missing?.length > 0 && (
                            <p className="mt-1.5 text-[11.5px] text-rose">Missing: {aiFeedback.missing.join("; ")}</p>
                          )}
                        </div>
                      )}
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted">Model answer</p>
                      <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-ink-soft">{current.answer}</p>
                      {current.explanation && <p className="mt-2 text-[12px] leading-relaxed text-muted">{current.explanation}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected !== null || aiFeedback ? (
                          <button onClick={advance} className="btn-primary !py-2 text-[11.5px]">Next question <ArrowRight className="h-3.5 w-3.5" /></button>
                        ) : (
                          <>
                            <button onClick={() => selfMark("full")} className="btn-primary !py-2 text-[11.5px]">Full marks</button>
                            <button onClick={() => selfMark("partial")} className="btn-secondary !py-2 text-[11.5px]">Half marks</button>
                            <button onClick={() => selfMark("missed")} className="btn-secondary !py-2 text-[11.5px]">I missed it</button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </Card>

          <aside className="space-y-3">
            <Card className="p-4">
              <p className="eyebrow">This session</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-paper px-2.5 py-2">
                  <p className="text-[10px] text-muted">Correct</p>
                  <p className="font-display text-lg font-semibold text-ink">{sessionLog.correct}</p>
                </div>
                <div className="rounded-lg bg-paper px-2.5 py-2">
                  <p className="text-[10px] text-muted">Marks</p>
                  <p className="font-display text-lg font-semibold text-ink">{sessionLog.marks}</p>
                </div>
              </div>
              <button onClick={() => start()} className="btn-secondary mt-3 w-full !py-2 text-[11px]">
                <RotateCcw className="h-3.5 w-3.5" /> Restart set
              </button>
            </Card>

            <Card className="p-4">
              <p className="eyebrow">Priority chapters</p>
              <p className="mt-1 text-[10.5px] text-muted">Ranked by lowest accuracy first.</p>
              <div className="mt-2 space-y-1.5">
                {weakChapterIds.slice(0, 4).map((id) => {
                  const c = CHAPTERS_BY_ID[id];
                  const s = stats[id];
                  return (
                    <Link
                      key={id}
                      href={`/practice?chapter=${id}`}
                      onClick={() => {
                        setParams((p) => ({ ...p, chapter: id }));
                        setMode("chapter");
                      }}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-2 text-[11px] hover:border-brand/30"
                    >
                      <span className="min-w-0 truncate font-medium text-ink-soft">{c?.title}</span>
                      <span className="shrink-0 font-semibold text-rose">{s?.accuracy ?? 0}%</span>
                    </Link>
                  );
                })}
                {weakChapterIds.length === 0 && <p className="rounded-lg border border-dashed border-line px-2.5 py-4 text-center text-[10.5px] text-muted">Solve a set to unlock priorities.</p>}
              </div>
            </Card>

            <Card className="border-ochre/20 bg-ochre-soft/40 p-4">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ochre">
                <TriangleAlert className="h-3.5 w-3.5" /> Exam habit
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-soft">
                Write the formula or format line first, then substitute. Method marks survive an arithmetic slip.
              </p>
            </Card>
          </aside>
        </div>
      )}

      {mode === "flashcards" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card className="p-5 sm:p-6">
            {!cardDef ? (
              <EmptyState icon={<Layers className="h-5 w-5" />} title="Deck is empty" description="Add a subject in Settings to build your deck." />
            ) : (
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="plum">{SUBJECT_BY_CODE[cardDef.subject].short}</Badge>
                  <Badge tone="muted">{CHAPTERS_BY_ID[cardDef.chapterId]?.title.slice(0, 40)}</Badge>
                  <span className="ml-auto text-[11px] text-muted">
                    {due.length ? `${due.length} due` : "practice deck"} · card {(cardIndex % cardPool.length) + 1}/{cardPool.length}
                  </span>
                </div>

                <button
                  onClick={() => setFlipped((f) => !f)}
                  className="mt-4 flex min-h-[220px] w-full flex-col items-center justify-center rounded-2xl border border-line bg-gradient-to-br from-paper to-brand-soft/30 px-6 py-10 text-center transition hover:border-brand/30"
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{flipped ? "Answer" : "Prompt"}</p>
                  <p className={cn("mt-2 max-w-xl leading-snug text-ink", flipped ? "text-[15px] font-medium" : "font-display text-[22px] font-semibold")}>
                    {flipped ? cardDef.back : cardDef.front}
                  </p>
                  <p className="mt-3 text-[10.5px] text-muted">{flipped ? "Rate your recall honestly" : "Tap to reveal"}</p>
                </button>

                {flipped ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <button onClick={() => rate(0)} className="rounded-xl border border-rose/30 bg-rose-soft/60 py-2 text-[11.5px] font-bold text-rose">Again</button>
                    <button onClick={() => rate(1)} className="rounded-xl border border-ochre/30 bg-ochre-soft/60 py-2 text-[11.5px] font-bold text-ochre">Hard</button>
                    <button onClick={() => rate(2)} className="rounded-xl border border-brand/30 bg-brand-soft/60 py-2 text-[11.5px] font-bold text-brand">Good</button>
                    <button onClick={() => rate(3)} className="rounded-xl border border-sky/30 bg-sky-soft/60 py-2 text-[11.5px] font-bold text-sky">Easy</button>
                  </div>
                ) : (
                  <button onClick={() => setFlipped(true)} className="btn-primary mt-3 w-full !py-2.5 text-xs">
                    Show answer
                  </button>
                )}
              </div>
            )}
          </Card>

          <aside className="space-y-3">
            <Card className="p-4">
              <p className="eyebrow">Deck health</p>
              <div className="mt-2 space-y-1.5 text-[11.5px]">
                <p className="flex justify-between text-muted">Due now <span className="font-semibold text-ink">{dueCards.length}</span></p>
                <p className="flex justify-between text-muted">Cards started <span className="font-semibold text-ink">{Object.keys(cards).length}</span></p>
                <p className="flex justify-between text-muted">Deck size <span className="font-semibold text-ink">{ALL_CARDS.length}</span></p>
              </div>
              <p className="mt-3 border-t border-line-soft pt-2 text-[10.5px] leading-relaxed text-muted">
                SM-2 scheduling: each rating changes the next review date, so weak cards resurface sooner.
              </p>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Why this works</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-soft">
                Re-reading feels productive but fades fast. Active recall at spaced intervals is the highest-yield 10 minutes in any study day.
              </p>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
