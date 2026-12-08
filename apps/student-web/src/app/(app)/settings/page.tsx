"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, Globe2, LogOut, Shield, Sparkles, Trash2, UserRound, Wand2 } from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECTS } from "@/content/subjects";
import { Badge, Card, SectionHeader } from "@/components/ui";
import { cn, downloadFile } from "@/lib/utils";

const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिंदी" },
  { id: "ta", label: "தமிழ்" },
];

export default function SettingsPage() {
  const router = useRouter();
  const {
    profile,
    updateProfile,
    subjects,
    signOut,
    preview,
    exitPreview,
    attempts,
    sessions,
    tasks,
    notes,
    lessonState,
    exams,
    toast,
  } = useStudent();

  const [form, setForm] = useState({
    full_name: profile?.full_name ?? "",
    exam_date: profile?.exam_date ?? "2027-02-16",
    target_score: profile?.target_score ?? 95,
    daily_study_minutes: profile?.daily_study_minutes ?? 180,
    ui_language: profile?.ui_language ?? "en",
  });
  const [selected, setSelected] = useState<string[]>(subjects);
  const [saved, setSaved] = useState(false);

  const toggleSubject = (code: string) => {
    setSelected((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const save = async () => {
    await updateProfile({
      full_name: form.full_name.trim() || "Student",
      exam_date: form.exam_date,
      target_score: Number(form.target_score) || 95,
      daily_study_minutes: Number(form.daily_study_minutes) || 180,
      ui_language: form.ui_language,
      selected_subject_codes: selected,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      subjects: selected,
      lessonState,
      notes,
      attempts,
      sessions,
      tasks,
      exams,
      version: "artha-2.0",
    };
    downloadFile(`arthaclass-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    toast("Data export downloaded");
  };

  const resetLocal = () => {
    if (!confirm("Clear data stored in this browser? Cloud data (if signed in) is not affected.")) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith("artha."))
      .forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem("artha.preview");
    router.replace("/");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="eyebrow">Workspace</p>
        <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-[13px] text-muted">Your exam target, subjects and study budget drive every recommendation in the app.</p>
      </div>

      <Card className="p-5">
        <SectionHeader eyebrow="Profile" title="About you" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="profile-name">Full name</label>
            <input id="profile-name" className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="profile-exam-date">Board exam date</label>
            <input id="profile-exam-date" type="date" className="input" value={form.exam_date} onChange={(e) => setForm({ ...form, exam_date: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="profile-target">Target score (%)</label>
            <input id="profile-target" type="number" min={40} max={100} className="input" value={form.target_score} onChange={(e) => setForm({ ...form, target_score: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label" htmlFor="profile-minutes">Daily study minutes</label>
            <input id="profile-minutes" type="number" min={30} max={600} step={15} className="input" value={form.daily_study_minutes} onChange={(e) => setForm({ ...form, daily_study_minutes: Number(e.target.value) })} />
          </div>
        </div>

        <div className="mt-4">
          <label className="label flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5" /> Tutor language</label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                onClick={() => setForm({ ...form, ui_language: l.id })}
                className={cn(
                  "rounded-xl border px-3 py-2 text-[12px] font-semibold transition",
                  form.ui_language === l.id ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-soft hover:border-ink/20"
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <SectionHeader
          eyebrow="Curriculum"
          title="Your subjects"
          subtitle="Six active subjects keep the planner realistic. Add more if your school requires them."
          action={
            <Link href="/onboarding" className="btn-secondary !px-3 !py-2 text-[11.5px]">
              <Wand2 className="h-3.5 w-3.5" /> Set-up journey
            </Link>
          }
        />
        <div className="mt-4 flex flex-wrap gap-2">
          {SUBJECTS.map((s) => {
            const on = selected.includes(s.code);
            return (
              <button
                key={s.code}
                onClick={() => toggleSubject(s.code)}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
                  on ? "border-brand bg-brand-soft/70" : "border-line bg-surface hover:border-ink/20"
                )}
              >
                <span className={cn("flex h-4 w-4 items-center justify-center rounded border", on ? "border-brand bg-brand text-paper" : "border-line")}>
                  {on && <Check className="h-3 w-3" />}
                </span>
                <span>
                  <span className={cn("block text-[12px] font-semibold", on ? "text-brand" : "text-ink")}>{s.name}</span>
                  <span className="block text-[9.5px] uppercase tracking-wider text-muted">{s.cbseCode} · {s.group}</span>
                </span>
              </button>
            );
          })}
        </div>
        {selected.length === 0 && <p className="mt-2 text-[11px] text-rose">Pick at least one subject.</p>}

        <div className="mt-5 flex items-center gap-3 border-t border-line-soft pt-4">
          <button onClick={save} disabled={selected.length === 0} className="btn-primary !py-2 text-xs">
            {saved ? <Check className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />} {saved ? "Saved" : "Save changes"}
          </button>
          <span className="text-[10.5px] text-muted">{selected.length} subjects active · plan regeneration uses these</span>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="eyebrow">Account</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">{preview ? "Preview mode" : profile?.full_name ?? "Student"}</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">{preview ? "Data is stored in this browser only." : "Signed in securely with Supabase Auth."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={exportData} className="btn-secondary !py-2 text-[11px]"><Download className="h-3.5 w-3.5" /> Export my data</button>
            <button
              onClick={async () => {
                if (preview) exitPreview();
                else await signOut();
                window.location.href = "/";
              }}
              className="btn-secondary !py-2 text-[11px]"
            >
              <LogOut className="h-3.5 w-3.5" /> {preview ? "Exit preview" : "Sign out"}
            </button>
          </div>
          <p className="mt-3 rounded-lg bg-paper px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
            <Shield className="mr-1 inline h-3 w-3" /> Row-level security means only you can read your progress rows. No ads, no data sale.
          </p>
        </Card>

        <Card className="p-5">
          <p className="eyebrow">Integrations</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">AI providers</h2>
          <div className="mt-2 space-y-1.5 text-[11.5px]">
            <p className="flex items-center justify-between text-muted">Groq · Llama 3.3 70B <Badge tone="brand" dot>primary</Badge></p>
            <p className="flex items-center justify-between text-muted">Google Gemini 2.5 Flash <Badge tone="muted">fallback</Badge></p>
            <p className="flex items-center justify-between text-muted">OpenRouter free tier <Badge tone="muted">fallback</Badge></p>
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            The tutor degrades gracefully: if a provider is missing, the next one is used; if all are unavailable, you get an exam-scaffold answer instead of an error.
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[10.5px] font-semibold text-brand">
            <Sparkles className="h-3 w-3" /> Answers grounded in your selected chapter
          </div>
        </Card>
      </div>

      <Card className="border-rose/20 p-5">
        <p className="eyebrow text-rose">Danger zone</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-[11.5px] leading-relaxed text-muted">
            Clear locally stored workspace data (preview mode, cached notes and tutor history). Cloud rows stay intact.
          </p>
          <button onClick={resetLocal} className="btn-secondary !border-rose/30 !py-2 text-[11px] !text-rose hover:!bg-rose-soft">
            <Trash2 className="h-3.5 w-3.5" /> Clear local data
          </button>
        </div>
      </Card>

      <p className="pb-2 text-center text-[10px] text-muted">
        ArthaClass v2.0 · CBSE Class XII Commerce · Session 2026–27 · Built for students, not for dashboards.
      </p>
    </div>
  );
}
