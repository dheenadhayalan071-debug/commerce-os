"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Flag,
  Gauge,
  History,
  Layers,
  ListChecks,
  Play,
  Timer,
  Trophy,
} from "lucide-react";
import { useStudent } from "@/lib/store";
import { mocksOnly } from "@/lib/diagnostic";
import { QUESTIONS } from "@/content/questions";
import { CHAPTERS_BY_ID } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import type { Question } from "@/content/types";
import { Badge, Card, Progress, SectionHeader } from "@/components/ui";
import { cn, formatClock, formatMinutes, shortDate } from "@/lib/utils";

type Paper = { title: string; subtitle: string; questions: Question[]; minutes: number; scope: string };

const MCQ = QUESTIONS.filter((q) => q.type === "mcq");

export default function TestsPage() {
  const { exams: allExams, saveExam, subjects, stats, toast } = useStudent();
  const exams = useMemo(() => mocksOnly(allExams), [allExams]);
  const [subject, setSubject] = useState(subjects[0] ?? "ACC");
  const [chapter, setChapter] = useState("");
  const [paper, setPaper] = useState<Paper | null>(null);

  useEffect(() => {
    if (!chapter) {
      const first = Object.values(stats).find((s) => s.chapter.subject === subject);
      setChapter(first?.chapter.id ?? "");
    }
  }, [subject, chapter, stats]);

  const buildPaper = (kind: "sprint" | "subject" | "chapter" | "board"): Paper | null => {
    if (kind === "sprint") {
      const pool = [...MCQ].sort(() => Math.random() - 0.5).slice(0, 10);
      return { title: "Diagnostic sprint", subtitle: "10 objective questions · mixed subjects", questions: pool, minutes: 15, scope: "Mixed" };
    }
    if (kind === "subject") {
      const pool = MCQ.filter((q) => q.subject === subject).slice(0, 20);
      if (!pool.length) return null;
      return {
        title: `${SUBJECT_BY_CODE[subject].name} — objective mock`,
        subtitle: `${pool.length} questions · ${SUBJECT_BY_CODE[subject].marks.theory}-mark paper pattern`,
        questions: pool,
        minutes: Math.max(15, pool.length * 2),
        scope: subject,
      };
    }
    if (kind === "chapter") {
      const pool = MCQ.filter((q) => q.chapterId === chapter);
      if (!pool.length) return null;
      return {
        title: `${CHAPTERS_BY_ID[chapter]?.title ?? "Chapter"} — check`,
        subtitle: `${pool.length} questions · chapter-level mastery test`,
        questions: pool,
        minutes: Math.max(8, pool.length * 2),
        scope: chapter,
      };
    }
    const pool = [...MCQ].sort(() => Math.random() - 0.5).slice(0, 20);
    return { title: "Board-pattern paper 1", subtitle: "20 questions · timed, marked, analysed", questions: pool, minutes: 45, scope: "Mixed" };
  };

  const best = exams.length ? Math.max(...exams.map((e) => Number(e.percentage ?? 0))) : 0;
  const avg = exams.length ? Math.round(exams.reduce((s, e) => s + Number(e.percentage ?? 0), 0) / exams.length) : 0;

  if (paper) {
    return (
      <TestRunner
        paper={paper}
        onExit={() => setPaper(null)}
        onSave={async (payload) => {
          await saveExam(payload);
          toast("Attempt saved — analytics updated");
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Examination hall</p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Rehearse the paper, not just the content.</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Timed objective papers with a question palette, mark-for-review and chapter-level diagnosis — auto-marked the moment you submit.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-xl border border-line bg-surface px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Attempts</p>
            <p className="font-display text-lg font-semibold text-ink">{exams.length}</p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Best</p>
            <p className="font-display text-lg font-semibold text-brand">{Math.round(best)}%</p>
          </div>
          <div className="rounded-xl border border-line bg-surface px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Average</p>
            <p className="font-display text-lg font-semibold text-ink">{avg}%</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <PaperCard
          icon={<Gauge className="h-4 w-4" />}
          tone="brand"
          title="Diagnostic sprint"
          meta="10 questions · 15 min"
          body="Calibrate your baseline across all six active subjects."
          onClick={() => setPaper(buildPaper("sprint"))}
        />
        <PaperCard
          icon={<ClipboardList className="h-4 w-4" />}
          tone="ochre"
          title="Board-pattern paper"
          meta="20 questions · 45 min"
          body="Mixed-subject paper that mirrors the MCQ and assertion blocks."
          onClick={() => setPaper(buildPaper("board"))}
        />
        <PaperCard
          icon={<Layers className="h-4 w-4" />}
          tone="plum"
          title="Subject mock"
          meta="Up to 20 questions · 40 min"
          body="One subject, full objective sweep, section-level feedback."
          onClick={() => setPaper(buildPaper("subject"))}
        />
        <PaperCard
          icon={<ListChecks className="h-4 w-4" />}
          tone="sky"
          title="Chapter check"
          meta="4–6 questions · 10 min"
          body="Close the loop right after a lesson."
          onClick={() => setPaper(buildPaper("chapter"))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Card className="p-4">
          <p className="eyebrow">Configure</p>
          <label className="label mt-3">Subject</label>
          <select aria-label="Filter papers by subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="input !py-2 text-[12.5px]">
            {SUBJECTS.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
          <label className="label mt-3">Chapter</label>
          <select aria-label="Filter papers by chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} className="input !py-2 text-[12.5px]">
            {Object.values(CHAPTERS_BY_ID)
              .filter((c) => c.subject === subject)
              .map((c) => (
                <option key={c.id} value={c.id}>Ch {c.no} · {c.title.slice(0, 38)}</option>
              ))}
          </select>
          <div className="mt-3 space-y-2">
            <button onClick={() => setPaper(buildPaper("subject"))} className="btn-primary w-full !py-2 text-[11.5px]">Start subject mock</button>
            <button onClick={() => setPaper(buildPaper("chapter"))} className="btn-secondary w-full !py-2 text-[11.5px]">Start chapter check</button>
          </div>
          <p className="mt-3 rounded-lg bg-paper px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
            Objective papers are auto-marked. For 3–6 mark written answers, use Practice&apos;s AI examiner instead.
          </p>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <SectionHeader eyebrow="History" title="Previous attempts" subtitle="Every mock is stored with its section analysis." />
            <div className="mt-3 space-y-2">
              {exams.length === 0 && (
                <div className="rounded-xl border border-dashed border-line px2 px-4 py-8 text-center">
                  <History className="mx-auto h-5 w-5 text-muted" />
                  <p className="mt-2 text-[12.5px] font-semibold text-ink">No attempts yet</p>
                  <p className="mt-0.5 text-[11px] text-muted">Start with the 10-question diagnostic — it takes 15 minutes.</p>
                </div>
              )}
              {exams.slice(0, 8).map((e) => {
                const pct = Number(e.percentage ?? 0);
                return (
                  <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
                    <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg text-[11px] font-bold", pct >= 70 ? "bg-brand-soft text-brand" : pct >= 40 ? "bg-ochre-soft text-ochre" : "bg-rose-soft text-rose")}>
                      {Math.round(pct)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{e.title}</p>
                      <p className="text-[10.5px] text-muted">
                        {shortDate(e.started_at)} · {e.total_score}/{e.max_score} marks · {formatMinutes(Math.round(Number(e.duration_seconds ?? 0) / 60))}
                      </p>
                    </div>
                    <Badge tone={pct >= 70 ? "brand" : pct >= 40 ? "ochre" : "rose"}>{pct}%</Badge>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="border-brand/15 bg-brand-soft/40 p-5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand">
              <Trophy className="h-3.5 w-3.5" /> Exam-day protocol
            </p>
            <div className="mt-2 grid gap-2 text-[11.5px] leading-relaxed text-ink-soft sm:grid-cols-3">
              <p><strong className="text-ink">15-minute read</strong> — read the whole paper and mark easy wins first.</p>
              <p><strong className="text-ink">Marks ≈ minutes</strong> — spend 1 minute per mark, and no more.</p>
              <p><strong className="text-ink">Working notes</strong> — write them even when the final number is wrong.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PaperCard({ icon, tone, title, meta, body, onClick }: { icon: React.ReactNode; tone: "brand" | "ochre" | "plum" | "sky"; title: string; meta: string; body: string; onClick: () => void }) {
  const tones = {
    brand: "bg-brand-soft text-brand",
    ochre: "bg-ochre-soft text-ochre",
    plum: "bg-plum-soft text-plum",
    sky: "bg-sky-soft text-sky",
  } as const;
  return (
    <button onClick={onClick} className="card group p-4 text-left transition hover:border-brand/30 hover:shadow-float">
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", tones[tone])}>{icon}</span>
      <p className="mt-2.5 font-display text-[16px] font-semibold text-ink">{title}</p>
      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">{meta}</p>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{body}</p>
      <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-brand opacity-0 transition group-hover:opacity-100">
        Start <ArrowRight className="h-3 w-3" />
      </span>
    </button>
  );
}

function TestRunner({
  paper,
  onExit,
  onSave,
}: {
  paper: Paper;
  onExit: () => void;
  onSave: (p: { title: string; answers: Record<string, string>; results: any; score: number; max: number; seconds: number; startedAt: string }) => Promise<void>;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState(paper.minutes * 60);
  const [submitted, setSubmitted] = useState(false);
  const [startedAt] = useState(new Date().toISOString());
  const [elapsed, setElapsed] = useState(0);

  const score = useMemo(() => {
    let s = 0;
    paper.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) s += q.marks;
    });
    return s;
  }, [answers, paper.questions]);
  const max = paper.questions.reduce((s, q) => s + q.marks, 0);

  useEffect(() => {
    if (submitted) return;
    const id = setInterval(() => {
      setLeft((s) => Math.max(0, s - 1));
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [submitted]);

  useEffect(() => {
    if (left === 0 && !submitted) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const submit = async () => {
    if (submitted) return;
    setSubmitted(true);
    const breakdown = paper.questions.reduce<Record<string, { correct: number; total: number; marks: number }>>((acc, q) => {
      const key = q.subject;
      acc[key] = acc[key] ?? { correct: 0, total: 0, marks: 0 };
      acc[key].total += 1;
      if (answers[q.id] === q.correctIndex) {
        acc[key].correct += 1;
        acc[key].marks += q.marks;
      }
      return acc;
    }, {});
    await onSave({
      title: paper.title,
      answers: Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, String(v)])),
      results: { paper: paper.title, breakdown, questions: paper.questions.map((q) => q.id) },
      score,
      max,
      seconds: elapsed,
      startedAt,
    });
  };

  const q = paper.questions[index];
  const answeredCount = Object.keys(answers).length;
  const pct = max ? Math.round((score / max) * 100) : 0;

  if (submitted) {
    const breakdown = paper.questions.reduce<Record<string, { correct: number; total: number }>>((acc, qq) => {
      acc[qq.subject] = acc[qq.subject] ?? { correct: 0, total: 0 };
      acc[qq.subject].total += 1;
      if (answers[qq.id] === qq.correctIndex) acc[qq.subject].correct += 1;
      return acc;
    }, {});
    return (
      <div className="space-y-4">
        <Card className="overflow-hidden border-brand/15 bg-gradient-to-br from-brand-soft/70 to-paper p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Result · {paper.title}</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
                {score} <span className="text-lg font-normal text-muted">/ {max} marks</span>
              </h1>
              <p className="mt-1 text-[12.5px] text-ink-soft">
                {pct}% · {answeredCount}/{paper.questions.length} attempted · {formatClock(elapsed)} used
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={onExit} className="btn-secondary !py-2 text-xs"><ArrowLeft className="h-3.5 w-3.5" /> Back to tests</button>
              <Link href="/analytics" className="btn-primary !py-2 text-xs">Analysis <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </div>
          <div className="mt-4">
            <Progress value={pct} height="h-2" />
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card className="p-5">
            <SectionHeader title="Question review" subtitle="Correct answers and explanations for every question." />
            <div className="mt-3 space-y-2">
              {paper.questions.map((qq, i) => {
                const chosen = answers[qq.id];
                const correct = chosen === qq.correctIndex;
                return (
                  <div key={qq.id} className={cn("rounded-xl border p-3.5", correct ? "border-brand/20 bg-brand-soft/25" : "border-rose/20 bg-rose-soft/20")}>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Q{i + 1} · {SUBJECT_BY_CODE[qq.subject].short}</span>
                      <Badge tone={correct ? "brand" : "rose"}>{correct ? "correct" : chosen === undefined ? "skipped" : "incorrect"}</Badge>
                    </div>
                    <p className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-ink">{qq.prompt}</p>
                    <p className="mt-1 text-[11.5px] text-brand">Answer: {qq.options?.[qq.correctIndex ?? 0]}</p>
                    {qq.explanation && <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{qq.explanation}</p>}
                  </div>
                );
              })}
            </div>
          </Card>
          <aside className="space-y-3">
            <Card className="p-4">
              <p className="eyebrow">Subject breakdown</p>
              <div className="mt-3 space-y-2.5">
                {Object.entries(breakdown).map(([code, b]) => (
                  <div key={code}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-ink-soft">{SUBJECT_BY_CODE[code]?.short ?? code}</span>
                      <span className="font-semibold text-ink">{b.correct}/{b.total}</span>
                    </div>
                    <Progress value={(b.correct / b.total) * 100} className="mt-1" tone={b.correct / b.total >= 0.7 ? "brand" : b.correct / b.total >= 0.4 ? "ochre" : "rose"} />
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-4">
              <p className="eyebrow">Next</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-soft">
                Wrong answers were added to your Mistakes drill and mastery map. Revisit them within 48 hours for the biggest retention gain.
              </p>
              <Link href="/practice?mode=mistakes" className="btn-secondary mt-2 w-full !py-2 text-[11px]">Open mistakes drill</Link>
            </Card>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex items-center gap-2">
          <button onClick={onExit} className="rounded-lg p-1.5 text-muted hover:bg-paper-deep hover:text-ink" aria-label="Exit"><ArrowLeft className="h-4 w-4" /></button>
          <div>
            <p className="text-[12.5px] font-semibold text-ink">{paper.title}</p>
            <p className="text-[10px] text-muted">{answeredCount}/{paper.questions.length} answered · {Object.values(flags).filter(Boolean).length} flagged</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[12px] font-bold", left < 120 ? "border-rose/30 bg-rose-soft text-rose" : "border-line bg-paper text-ink")}>
            <Timer className="h-3.5 w-3.5" /> {formatClock(left)}
          </span>
          <button onClick={submit} className="btn-primary !py-2 text-[11.5px]">Submit paper</button>
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Badge tone="brand">{SUBJECT_BY_CODE[q.subject].short}</Badge>
            <Badge tone="muted">{q.difficulty}</Badge>
            <span className="ml-auto text-[11px] font-semibold text-muted">Q{index + 1} of {paper.questions.length}</span>
          </div>
          <p className="mt-4 text-[15px] font-medium leading-relaxed text-ink">{q.prompt}</p>
          <div className="mt-4 space-y-2">
            {q.options?.map((opt, i) => (
              <button
                key={opt}
                onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13px] transition",
                  answers[q.id] === i ? "border-brand bg-brand-soft/60 text-ink" : "border-line bg-surface text-ink-soft hover:border-brand/30"
                )}
              >
                <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold", answers[q.id] === i ? "border-brand bg-brand text-paper" : "border-line text-muted")}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="leading-relaxed">{opt}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
            <button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="btn-secondary !py-2 text-[11.5px] disabled:opacity-40">
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <button
              onClick={() => setFlags((f) => ({ ...f, [q.id]: !f[q.id] }))}
              className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold", flags[q.id] ? "border-ochre/40 bg-ochre-soft text-ochre" : "border-line text-muted hover:text-ink")}
            >
              <Flag className="h-3.5 w-3.5" /> {flags[q.id] ? "Flagged" : "Mark for review"}
            </button>
            <button onClick={() => setIndex((i) => Math.min(paper.questions.length - 1, i + 1))} className="btn-primary !py-2 text-[11.5px]">
              Next <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </Card>

        <Card className="h-fit p-4">
          <p className="eyebrow">Question palette</p>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {paper.questions.map((qq, i) => {
              const answered = answers[qq.id] !== undefined;
              const flagged = flags[qq.id];
              return (
                <button
                  key={qq.id}
                  onClick={() => setIndex(i)}
                  className={cn(
                    "flex h-8 items-center justify-center rounded-lg border text-[11px] font-bold transition",
                    i === index ? "border-ink bg-ink text-paper" : flagged ? "border-ochre bg-ochre-soft text-ochre" : answered ? "border-brand/40 bg-brand-soft text-brand" : "border-line bg-surface text-muted"
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 space-y-1.5 border-t border-line-soft pt-2 text-[10px] text-muted">
            <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded bg-brand" /> answered</p>
            <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded bg-ochre" /> flagged</p>
            <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded border border-line bg-surface" /> not visited</p>
          </div>
          <button onClick={submit} className="btn-secondary mt-3 w-full !py-2 text-[11px]"><Play className="h-3 w-3" /> Finish & mark</button>
        </Card>
      </div>
    </div>
  );
}
