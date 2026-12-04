"use client";

import React, { useState } from "react";
import { Check, Clock, Flag, ChevronLeft, ChevronRight } from "lucide-react";

export default function ExamSimulator({
  attemptId,
  questions,
  answers,
  savedAck,
  remainingSec,
  onAnswerChange,
  onFinalize,
}: {
  attemptId: number;
  questions: any[];
  answers: Record<number, string>;
  savedAck: Record<number, string>;
  remainingSec: number;
  onAnswerChange: (questionId: number, value: string) => void;
  onFinalize: () => void;
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [reviewFlags, setReviewFlags] = useState<Record<number, boolean>>({});
  const [sectionFilter, setSectionFilter] = useState<"all" | "mcq" | "numerical" | "case_study">("all");

  const filteredQuestions =
    sectionFilter === "all" ? questions : questions.filter((q) => q.question_type === sectionFilter);
  const activeQ = filteredQuestions[currentIdx] || filteredQuestions[0];

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const toggleReview = (qid: number) => {
    setReviewFlags((prev) => ({ ...prev, [qid]: !prev[qid] }));
  };

  const answeredCount = questions.filter((q) => (answers[q.id] || "").trim().length > 0).length;

  return (
    <div className="space-y-4">
      {/* Top Exam Header Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 sticky top-2 z-10 shadow-md">
        <div>
          <div className="text-[11px] text-indigo-300 font-semibold uppercase">
            CBSE Board Exam Simulator · Attempt #{attemptId}
          </div>
          <div className="text-sm font-bold">
            Answered {answeredCount} / {questions.length}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="font-mono text-lg font-bold text-amber-300 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {formatClock(remainingSec)}
          </div>
          <button
            onClick={onFinalize}
            className="px-4 py-2 bg-emerald-500 text-white text-sm font-semibold rounded-xl hover:bg-emerald-600"
          >
            Submit &amp; Evaluate
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: `All (${questions.length})` },
            { id: "mcq", label: "Section A · MCQs" },
            { id: "numerical", label: "Section B · Numericals" },
            { id: "case_study", label: "Section C · Case Studies" },
          ] as const
        ).map((sec) => (
          <button
            key={sec.id}
            onClick={() => {
              setSectionFilter(sec.id);
              setCurrentIdx(0);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              sectionFilter === sec.id
                ? "bg-indigo-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Active Question Workspace */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          {activeQ ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold uppercase">
                    Q{currentIdx + 1} · {activeQ.question_type.replace("_", " ")} ({activeQ.marks} Marks)
                  </span>
                  <span className="text-xs text-slate-400">{activeQ.source_provenance}</span>
                </div>
                <div className="flex items-center gap-3">
                  {savedAck[activeQ.id] && (
                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Saved ({savedAck[activeQ.id]})
                    </span>
                  )}
                  <button
                    onClick={() => toggleReview(activeQ.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 border ${
                      reviewFlags[activeQ.id]
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {reviewFlags[activeQ.id] ? "Marked for Review" : "Mark for Review"}
                  </button>
                </div>
              </div>

              <p className="text-[15px] font-medium text-slate-900 leading-relaxed">{activeQ.prompt}</p>

              {activeQ.question_type === "mcq" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(activeQ.options || []).map((opt: any) => (
                    <button
                      key={opt.id}
                      onClick={() => onAnswerChange(activeQ.id, opt.id)}
                      className={`text-left p-3.5 rounded-xl border text-sm transition ${
                        answers[activeQ.id] === opt.id
                          ? "bg-indigo-50 border-indigo-600 text-indigo-950 font-semibold ring-1 ring-indigo-600"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-bold mr-2">{opt.id}.</span>
                      {opt.text}
                    </button>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={6}
                  value={answers[activeQ.id] || ""}
                  onChange={(e) => onAnswerChange(activeQ.id, e.target.value)}
                  placeholder="Write your step-wise Working Notes (WN) and final answer here. Every keystroke autosaves to Supabase..."
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button
                  disabled={currentIdx >= filteredQuestions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(filteredQuestions.length - 1, i + 1))}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40 flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">No questions in this section.</p>
          )}
        </div>

        {/* Question Palette */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 h-fit">
          <div className="text-xs font-bold uppercase text-slate-500">Question Palette</div>
          <div className="grid grid-cols-5 gap-2">
            {filteredQuestions.map((q, idx) => {
              const isAnswered = (answers[q.id] || "").trim().length > 0;
              const isReview = reviewFlags[q.id];
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-9 rounded-lg text-xs font-bold transition border ${
                    isCurrent ? "ring-2 ring-indigo-600" : ""
                  } ${
                    isReview
                      ? "bg-amber-100 border-amber-400 text-amber-900"
                      : isAnswered
                      ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" /> Answered
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400" /> Marked for Review
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" /> Not Answered
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
