"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Infinity as InfinityIcon,
  Loader2,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useStudent } from "@/lib/store";
import { SUBJECTS } from "@/content/subjects";
import { CHAPTERS } from "@/content/chapters";
import { QUESTIONS } from "@/content/questions";
import { LESSONS } from "@/content/lessons";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Lessons examiners reward",
    body: "NCERT-aligned chapters rewritten as board-ready notes: formats, working notes, value points and the traps that cost marks.",
  },
  {
    icon: ClipboardList,
    title: "Board-pattern mock tests",
    body: "Timed papers with question palette, mark-for-review and instant chapter-level analysis — the real exam, rehearsed.",
  },
  {
    icon: Brain,
    title: "Spaced repetition built in",
    body: "Every formula and definition becomes a flashcard scheduled by SM-2, so retention survives the February rush.",
  },
  {
    icon: BarChart3,
    title: "Mastery, not vibes",
    body: "A single readiness score blends accuracy, coverage and retention — and predicts your board band per subject.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { status, enterPreview } = useStudent();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() || email.split("@")[0] } },
        });
        if (err) throw err;
        if (!data.session) setNotice("Account created. Check your inbox to confirm the email, then sign in.");
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
      }
    } catch (err: any) {
      const msg = String(err?.message ?? "Authentication failed");
      if (msg.toLowerCase().includes("provider")) setError("Google sign-in isn't enabled on this Supabase project yet — use email below, or enable Google in Supabase → Authentication → Providers.");
      else setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) setError(`${err.message}. Enable the Google provider in Supabase → Authentication → Providers.`);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand-soft blur-3xl" />
      <div className="pointer-events-none absolute -bottom-52 -left-32 h-[420px] w-[420px] rounded-full bg-ochre-soft blur-3xl" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-paper">
            <span className="font-display text-lg font-semibold leading-none">A</span>
            <span className="absolute bottom-1 left-1.5 right-1.5 h-[2px] rounded-full bg-ochre/80" />
          </span>
          <div>
            <p className="font-display text-[17px] font-semibold leading-none text-ink">ArthaClass</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">CBSE XII · 2026–27</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-[11px] font-medium text-muted sm:flex">
          <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
          Aligned to official CBSE syllabus, SQP & NCERT
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 pb-16">
        <div className="grid items-start gap-10 pt-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-12">
          <section>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-[11px] font-semibold text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              Built for the 2026–27 board cycle
            </div>
            <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.06] tracking-tight text-ink sm:text-[56px]">
              The study system that gets you to a <span className="relative whitespace-nowrap text-brand">95+<span className="absolute -bottom-1 left-0 h-[5px] w-full rounded-full bg-ochre/35" /></span> in Commerce.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              Nine subjects, one workspace: master NCERT concepts, drill board-pattern questions, clear spaced-repetition decks and let an AI tutor trained on CBSE marking schemes close the gaps.
            </p>

            <ul className="mt-6 grid gap-2.5 text-[13.5px] text-ink-soft sm:grid-cols-2">
              {[
                "Chapter-wise mastery, not just completion",
                "Accountancy formats & working notes",
                "Timed mocks with section analysis",
                "Daily adaptive study plan",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5">
              {[
                { k: String(SUBJECTS.length), v: "subjects" },
                { k: String(CHAPTERS.length), v: "chapters mapped" },
                { k: String(LESSONS.length), v: "deep-dive lessons" },
                { k: String(QUESTIONS.length), v: "board-style questions" },
              ].map((s) => (
                <div key={s.v}>
                  <p className="font-display text-2xl font-semibold leading-none text-ink">{s.k}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{s.v}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-1.5">
              {SUBJECTS.map((s) => (
                <span key={s.code} className="chip">
                  {s.short} <span className="text-muted/80">{s.cbseCode}</span>
                </span>
              ))}
            </div>
          </section>

          <section className="lg:sticky lg:top-8">
            <div className="card overflow-hidden">
              <div className="border-b border-line-soft bg-paper/60 px-5 py-4">
                <div className="flex gap-1 rounded-xl bg-paper-deep/70 p-1">
                  {(["signup", "signin"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setMode(m);
                        setError(null);
                        setNotice(null);
                      }}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                        mode === m ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                      }`}
                    >
                      {m === "signup" ? "Create account" : "Sign in"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5">
                <h2 className="font-display text-xl font-semibold text-ink">
                  {mode === "signup" ? "Start your board year" : "Welcome back"}
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  {mode === "signup"
                    ? "One account, all nine subjects. Your progress syncs across devices."
                    : "Pick up exactly where you stopped."}
                </p>

                <button
                  onClick={google}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface py-2.5 text-[13px] font-semibold text-ink transition hover:border-ink/20 hover:bg-paper"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
                    <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
                  </svg>
                  Continue with Google
                </button>

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-line" />
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">or email</span>
                  <div className="h-px flex-1 bg-line" />
                </div>

                <form onSubmit={submit} className="space-y-3">
                  {mode === "signup" && (
                    <div>
                      <label className="label" htmlFor="name">Full name</label>
                      <input id="name" className="input" placeholder="Aarav Sharma" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                    </div>
                  )}
                  <div>
                    <label className="label" htmlFor="email">Email</label>
                    <input id="email" type="email" required className="input" placeholder="you@school.edu" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  </div>
                  <div>
                    <label className="label" htmlFor="password">Password</label>
                    <input id="password" type="password" required minLength={8} className="input" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
                  </div>
                  {error && <p className="rounded-lg border border-rose/20 bg-rose-soft px-3 py-2 text-[11px] font-medium leading-relaxed text-rose">{error}</p>}
                  {notice && <p className="rounded-lg border border-brand/20 bg-brand-soft px-3 py-2 text-[11px] font-medium leading-relaxed text-brand">{notice}</p>}
                  <button type="submit" disabled={busy} className="btn-primary w-full">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    {mode === "signup" ? "Create my workspace" : "Sign in"}
                  </button>
                </form>

                <button
                  onClick={() => {
                    enterPreview();
                    router.push("/dashboard");
                  }}
                  className="mt-3 w-full rounded-xl py-2 text-[11.5px] font-semibold text-muted underline-offset-4 hover:text-brand hover:underline"
                >
                  Just looking? Preview the workspace first
                </button>
                <p className="mt-2 text-center text-[10.5px] leading-relaxed text-muted">
                  Inside: a <span className="font-semibold text-ink-soft">20-minute readiness check</span> across every
                  subject — it writes your next two weeks.
                </p>
              </div>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-muted">
              <InfinityIcon className="h-3 w-3" /> Free for students · no card · your data stays private
            </p>
          </section>
        </div>

        <section className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3 font-display text-[17px] font-semibold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{f.body}</p>
              </div>
            );
          })}
        </section>

        <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <CalendarCheck className="h-5 w-5 text-brand" />
            <div>
              <p className="text-[13px] font-semibold text-ink">Board exam window: February 2027</p>
              <p className="text-[11px] text-muted">Your plan adapts every day to the days you actually have left.</p>
            </div>
          </div>
          <Link href="/resources" className="btn-secondary !py-2 text-xs">
            Official CBSE & NCERT library <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </main>

      <footer className="relative border-t border-line px-5 py-6 text-center text-[10.5px] leading-relaxed text-muted">
        ArthaClass is an independent study platform. Syllabus, sample papers and textbooks are linked from official CBSE and NCERT sources;
        always confirm the latest circular on cbseacademic.nic.in.
      </footer>
    </div>
  );
}
