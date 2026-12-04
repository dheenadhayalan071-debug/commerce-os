"use client";

import React, { useState } from "react";
import { GraduationCap, CheckCircle2, ArrowRight } from "lucide-react";

export default function OnboardingWizard({
  initialName,
  onComplete,
}: {
  initialName: string;
  onComplete: (data: {
    selected_subject_codes: string[];
    target_score: number;
    daily_study_minutes: number;
    ui_language: "en" | "hi" | "ta";
  }) => Promise<void>;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [opt1, setOpt1] = useState<"APMAT" | "MAT" | "PED" | "NONE">("APMAT");
  const [opt2, setOpt2] = useState<"POL" | "IP" | "NONE">("IP");
  const [targetScore, setTargetScore] = useState(95);
  const [dailyMins, setDailyMins] = useState(180);
  const [language, setLanguage] = useState<"en" | "hi" | "ta">("en");
  const [saving, setSaving] = useState(false);

  const handleFinish = async () => {
    setSaving(true);
    const codes = ["ACC", "BST", "ECO", "ENG"];
    if (opt1 !== "NONE") codes.push(opt1);
    if (opt2 !== "NONE") codes.push(opt2);
    await onComplete({
      selected_subject_codes: codes,
      target_score: targetScore,
      daily_study_minutes: dailyMins,
      ui_language: language,
    });
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Welcome to ArthaClass, {initialName}</h1>
              <p className="text-xs text-slate-500">Step {step} of 2 · Personalise your CBSE Class XII 2026–27 plan</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <span className={`w-8 h-1.5 rounded-full ${step >= 1 ? "bg-indigo-600" : "bg-slate-200"}`} />
            <span className={`w-8 h-1.5 rounded-full ${step >= 2 ? "bg-indigo-600" : "bg-slate-200"}`} />
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">1. Confirm your CBSE Class XII Commerce subjects</h2>
              <p className="text-xs text-slate-500 mt-1">Your 4 core Commerce subjects are included automatically.</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {["Accountancy (055)", "Business Studies (054)", "Economics (030)", "English Core (301)"].map((s) => (
                <div key={s} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{s}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Optional Subject 1 (Applied Maths / Physical Education / Core Maths):</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: "APMAT", label: "Applied Maths (241)", sub: "Commerce Maths" },
                    { id: "PED", label: "Physical Ed. (048)", sub: "70m + 30m Practical" },
                    { id: "MAT", label: "Core Maths (041)", sub: "Standard CBSE" },
                    { id: "NONE", label: "None", sub: "Skip" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOpt1(opt.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      opt1 === opt.id
                        ? "bg-indigo-50 border-indigo-600 ring-1 ring-indigo-600"
                        : "bg-white border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Optional Subject 2 (Either Political Science OR Informatics Practices):</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "IP", label: "Informatics Practices (065)", sub: "Python Pandas & SQL" },
                    { id: "POL", label: "Political Science (028)", sub: "World & Indian Politics" },
                    { id: "NONE", label: "Neither", sub: "Skip 6th subject" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOpt2(opt.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      opt2 === opt.id
                        ? "bg-indigo-50 border-indigo-600 ring-1 ring-indigo-600"
                        : "bg-white border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 flex items-center justify-center gap-2"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">2. Set your Board Exam goal & study pace</h2>
              <p className="text-xs text-slate-500 mt-1">We use this to build your daily non-conflicting study plan.</p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Target CBSE Board Score</span>
                  <span className="text-indigo-600">{targetScore}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={100}
                  value={targetScore}
                  onChange={(e) => setTargetScore(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Daily Study Budget</span>
                  <span className="text-indigo-600">{dailyMins} mins / day ({(dailyMins / 60).toFixed(1)} hrs)</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={30}
                  value={dailyMins}
                  onChange={(e) => setDailyMins(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred Interface Language</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { code: "en", label: "English" },
                      { code: "hi", label: "हिन्दी (Hindi)" },
                      { code: "ta", label: "தமிழ் (Tamil)" },
                    ] as const
                  ).map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLanguage(l.code)}
                      className={`py-2 rounded-lg border text-xs font-semibold ${
                        language === l.code
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-200"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                disabled={saving}
                className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Building Your Study Plan..." : "Build My Personalised Plan"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
