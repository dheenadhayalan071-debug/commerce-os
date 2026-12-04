"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  BarChart3,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  FileText,
  Bookmark,
  RefreshCw,
  ExternalLink,
  LogOut,
  ArrowRight,
  Send,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { computeMastery, evaluateQuestion } from "@/lib/evaluator";
import { Lang, t } from "@/lib/i18n";
import MarkdownLesson from "@/components/MarkdownLesson";
import MasteryRing from "@/components/MasteryRing";
import OnboardingWizard from "@/components/OnboardingWizard";
import ExamSimulator from "@/components/ExamSimulator";

type TabId = "dashboard" | "subjects" | "exams" | "tutor" | "resources" | "analytics";

export default function CommerceOSApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Auth state
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Supabase data
  const [subjects, setSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [masteryRows, setMasteryRows] = useState<any[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Record<number, any>>({});
  const [examAttempts, setExamAttempts] = useState<any[]>([]);

  // Selection state
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [activeLesson, setActiveLesson] = useState<any>(null);

  // Global Focus Timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerSavedMsg, setTimerSavedMsg] = useState<string | null>(null);

  // Exam Simulator state
  const [activeExamId, setActiveExamId] = useState<number | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<number, string>>({});
  const [savedAck, setSavedAck] = useState<Record<number, string>>({});
  const [examResult, setExamResult] = useState<any>(null);
  const [examRemainingSec, setExamRemainingSec] = useState<number>(1200);

  // AI Tutor state
  const [tutorHistory, setTutorHistory] = useState<any[]>([]);
  const [tutorInput, setTutorInput] = useState("");
  const [tutorMode, setTutorMode] = useState<"explain" | "hint">("explain");
  const [tutorSending, setTutorSending] = useState(false);

  const loadCurriculumAndUserData = useCallback(async (userId: string, userEmail: string, userName?: string) => {
    const [subRes, chRes, lesRes, resRes, qRes] = await Promise.all([
      supabase.from("subjects").select("*").order("id"),
      supabase.from("chapters").select("*").order("order_index"),
      supabase.from("lessons").select("*").order("id"),
      supabase.from("official_resources").select("*").order("id"),
      supabase.from("questions").select("*").order("id"),
    ]);

    const subs = subRes.data || [];
    const chs = chRes.data || [];
    const less = lesRes.data || [];
    setSubjects(subs);
    setChapters(chs);
    setLessons(less);
    setResources(resRes.data || []);
    setQuestions(qRes.data || []);

    // Auto-select first subject & lesson so Subjects view is never blank
    if (subs.length > 0) {
      setSelectedSubject((prev: any) => prev || subs[0]);
    }
    if (less.length > 0) {
      setActiveLesson((prev: any) => prev || less[0]);
    }

    let { data: prof } = await supabase.from("student_profiles").select("*").eq("id", userId).maybeSingle();
    if (!prof) {
      const { data: created } = await supabase
        .from("student_profiles")
        .insert({
          id: userId,
          full_name: userName || userEmail.split("@")[0],
          ui_language: "en",
          target_score: 95,
          exam_date: "2027-02-16",
          daily_study_minutes: 180,
          onboarding_completed: false,
        })
        .select()
        .single();
      prof = created;
    }
    setProfile(prof);
    if (prof?.ui_language) setLang(prof.ui_language as Lang);

    let { data: userTasks } = await supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", userId)
      .order("scheduled_date");

    if (!userTasks || userTasks.length === 0) {
      const today = new Date().toISOString().slice(0, 10);
      const subById = Object.fromEntries(subs.map((s: any) => [s.id, s]));
      const initialTasks = chs.slice(0, 4).map((ch: any, i: number) => ({
        user_id: userId,
        subject_code: subById[ch.subject_id]?.code || "ACC",
        chapter_id: ch.id,
        task_type: i % 2 === 0 ? "learn" : "practice",
        title: `${i % 2 === 0 ? "Study" : "Practice"}: ${ch.title}`,
        scheduled_date: today,
        planned_minutes: 45,
        status: "pending",
      }));
      if (initialTasks.length > 0) {
        const { data: inserted } = await supabase.from("study_tasks").insert(initialTasks).select();
        userTasks = inserted || [];
      }
    }
    setTasks(userTasks || []);

    const [mRes, lpRes, eaRes] = await Promise.all([
      supabase.from("topic_mastery").select("*").eq("user_id", userId).order("chapter_id"),
      supabase.from("lesson_progress").select("*").eq("user_id", userId),
      supabase.from("exam_attempts").select("*").eq("user_id", userId).order("started_at", { ascending: false }),
    ]);

    setMasteryRows(mRes.data || []);
    const lpMap: Record<number, any> = {};
    (lpRes.data || []).forEach((r: any) => {
      lpMap[r.lesson_id] = r;
    });
    setLessonProgress(lpMap);
    setExamAttempts(eaRes.data || []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      setSession(s);
      if (s?.user) {
        await loadCurriculumAndUserData(s.user.id, s.user.email || "", s.user.user_metadata?.full_name);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, s) => {
      setSession(s);
      if (s?.user) {
        await loadCurriculumAndUserData(s.user.id, s.user.email || "", s.user.user_metadata?.full_name);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [loadCurriculumAndUserData]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!activeExamId || examResult) return;
    const id = setInterval(() => setExamRemainingSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [activeExamId, examResult]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName || email.split("@")[0] } },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const handleSaveStudySession = async () => {
    if (!session?.user) return;
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    await supabase.from("study_sessions").insert({ user_id: session.user.id, duration_minutes: mins });
    setTimerRunning(false);
    setTimerSeconds(0);
    setTimerSavedMsg(`Saved ${mins}m`);
    setTimeout(() => setTimerSavedMsg(null), 2500);
  };

  const handleCompleteTask = async (task: any) => {
    const { data } = await supabase
      .from("study_tasks")
      .update({ status: "completed", actual_minutes: task.planned_minutes, completed_at: new Date().toISOString() })
      .eq("id", task.id)
      .select()
      .single();
    if (data) setTasks((prev) => prev.map((tk) => (tk.id === task.id ? data : tk)));
  };

  const handleRegeneratePlan = async () => {
    if (!session?.user) return;
    const today = new Date().toISOString().slice(0, 10);
    const subById = Object.fromEntries(subjects.map((s) => [s.id, s]));
    const newTasks = chapters.slice(0, 4).map((ch, i) => ({
      user_id: session.user.id,
      subject_code: subById[ch.subject_id]?.code || "ACC",
      chapter_id: ch.id,
      task_type: i % 2 === 0 ? "revision" : "practice",
      title: `${i % 2 === 0 ? "Spaced Revision" : "CBSE Practice"}: ${ch.title}`,
      scheduled_date: today,
      planned_minutes: 40,
      status: "pending",
    }));
    const { data } = await supabase.from("study_tasks").insert(newTasks).select();
    if (data) setTasks((prev) => [...data, ...prev]);
  };

  const handleToggleLessonProgress = async (lesson: any, field: "completed" | "bookmarked") => {
    if (!session?.user) return;
    const cur = lessonProgress[lesson.id] || { completed: false, bookmarked: false };
    const nextVal = !cur[field];
    const payload = {
      user_id: session.user.id,
      lesson_id: lesson.id,
      completed: field === "completed" ? nextVal : cur.completed,
      bookmarked: field === "bookmarked" ? nextVal : cur.bookmarked,
      updated_at: new Date().toISOString(),
    };
    const { data } = await supabase
      .from("lesson_progress")
      .upsert(payload, { onConflict: "user_id,lesson_id" })
      .select()
      .single();
    if (data) setLessonProgress((prev) => ({ ...prev, [lesson.id]: data }));

    if (field === "completed" && nextVal) {
      const ch = chapters.find((c) => c.id === lesson.chapter_id);
      const sub = subjects.find((s) => s.id === ch?.subject_id);
      if (ch) {
        const existing = masteryRows.find((m) => m.chapter_id === ch.id);
        const a = Number(existing?.accuracy_score || 0);
        const r = Number(existing?.retention_score || 0);
        const c = 100;
        const tr = Number(existing?.transfer_score || 0);
        const mScore = computeMastery(a, r, c, tr);
        const { data: mData } = await supabase
          .from("topic_mastery")
          .upsert(
            {
              user_id: session.user.id,
              subject_code: sub?.code || "ACC",
              chapter_id: ch.id,
              chapter_title: ch.title,
              accuracy_score: a,
              retention_score: r,
              completion_score: c,
              transfer_score: tr,
              mastery_score: mScore,
              evidence_count: (existing?.evidence_count || 0) + 1,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,chapter_id" }
          )
          .select()
          .single();
        if (mData) setMasteryRows((prev) => [...prev.filter((x) => x.chapter_id !== ch.id), mData]);
      }
    }
  };

  const handleStartExam = async () => {
    if (!session?.user || questions.length === 0) return;
    const maxScore = questions.reduce((acc, q) => acc + Number(q.marks || 1), 0);
    const { data } = await supabase
      .from("exam_attempts")
      .insert({
        user_id: session.user.id,
        title: "CBSE Class XII Commerce — Official SQP Pattern Assessment (2026–27)",
        paper_snapshot: questions,
        answers: {},
        max_score: maxScore,
        status: "in_progress",
      })
      .select()
      .single();
    if (data) {
      setActiveExamId(data.id);
      setExamAnswers({});
      setSavedAck({});
      setExamResult(null);
      setExamRemainingSec(1200);
    }
  };

  const handleAnswerChange = async (questionId: number, value: string) => {
    const updated = { ...examAnswers, [questionId]: value };
    setExamAnswers(updated);
    if (!activeExamId) return;
    const { error } = await supabase.from("exam_attempts").update({ answers: updated }).eq("id", activeExamId);
    if (!error) setSavedAck((prev) => ({ ...prev, [questionId]: new Date().toLocaleTimeString() }));
  };

  const handleFinalizeExam = async () => {
    if (!activeExamId || !session?.user) return;
    let totalAwarded = 0;
    let maxScore = 0;
    const detailed = questions.map((q) => {
      const ev = evaluateQuestion(q, examAnswers[q.id] || "");
      totalAwarded += ev.marks_awarded;
      maxScore += ev.max_marks;
      return {
        question_id: q.id,
        question_type: q.question_type,
        prompt: q.prompt,
        response_text: examAnswers[q.id] || "",
        ...ev,
      };
    });
    const pct = maxScore > 0 ? Math.round((totalAwarded / maxScore) * 1000) / 10 : 0;

    const { data } = await supabase
      .from("exam_attempts")
      .update({
        results: detailed,
        total_score: totalAwarded,
        max_score: maxScore,
        percentage: pct,
        status: "evaluated",
        submitted_at: new Date().toISOString(),
      })
      .eq("id", activeExamId)
      .select()
      .single();

    if (data) {
      setExamResult(data);
      setExamAttempts((prev) => [data, ...prev.filter((a) => a.id !== data.id)]);
    }
  };

  const handleSendTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorInput.trim() || tutorSending) return;
    const query = tutorInput.trim();
    setTutorInput("");
    setTutorSending(true);
    setTutorHistory((prev) => [...prev, { role: "user", content: query, sources: [] }]);

    // Grounded retrieval from Supabase lessons
    const terms = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const ranked = [...lessons]
      .map((l) => {
        const hay = `${l.title} ${l.content_markdown} ${(l.key_notes || []).join(" ")}`.toLowerCase();
        const score = terms.reduce((acc, term) => acc + (hay.includes(term) ? 1 : 0), 0);
        return { l, score };
      })
      .sort((a, b) => b.score - a.score);

    const best = ranked[0]?.l;
    const sources = best ? [{ title: best.title, provenance: best.source_provenance }] : [];
    const context = best ? `${best.title}\n${best.content_markdown}` : "";

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query, context, language: lang, mode: tutorMode }),
      });
      const data = await res.json();
      if (data.answer) {
        setTutorHistory((prev) => [
          ...prev,
          { role: "assistant", content: data.answer, sources, provider: data.provider },
        ]);
        setTutorSending(false);
        return;
      }
    } catch {
      // fall through to grounded fallback
    }

    const fallback = best
      ? `### ${best.title}\n\n${(best.key_notes || []).map((n: string) => `- ${n}`).join("\n")}`
      : "Please try asking a specific CBSE Class XII Commerce question (Accountancy, BST, Economics, Applied Maths, IP, or Political Science).";
    setTutorHistory((prev) => [...prev, { role: "assistant", content: fallback, sources, provider: "grounded" }]);
    setTutorSending(false);
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const subjectName = (s: any) => {
    if (lang === "hi" && s.name_hi) return s.name_hi;
    if (lang === "ta" && s.name_ta) return s.name_ta;
    return s.name;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Loading ArthaClass...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-600/30">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">ArthaClass</h1>
              <p className="text-xs text-slate-500">CBSE Class XII Commerce (2026–27) · Master Clearly</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setAuthMode("signup")}
              className={`py-2 text-xs font-semibold rounded-lg transition ${
                authMode === "signup" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              Create Account
            </button>
            <button
              onClick={() => setAuthMode("signin")}
              className={`py-2 text-xs font-semibold rounded-lg transition ${
                authMode === "signin" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "signup" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{authError}</div>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
            >
              {authBusy ? "Please wait..." : authMode === "signup" ? "Start Learning Free" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (profile && profile.onboarding_completed === false) {
    return (
      <OnboardingWizard
        initialName={profile.full_name || "Student"}
        onComplete={async (data) => {
          const { data: updated } = await supabase
            .from("student_profiles")
            .update({
              selected_subject_codes: data.selected_subject_codes,
              target_score: data.target_score,
              daily_study_minutes: data.daily_study_minutes,
              ui_language: data.ui_language,
              onboarding_completed: true,
              updated_at: new Date().toISOString(),
            })
            .eq("id", session.user.id)
            .select()
            .single();
          if (updated) {
            setProfile(updated);
            setLang(data.ui_language);
          }
        }}
      />
    );
  }

  const completedTasks = tasks.filter((tk) => tk.status === "completed").length;
  const adherencePct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const overallMastery =
    masteryRows.length > 0
      ? Math.round((masteryRows.reduce((acc, m) => acc + Number(m.mastery_score || 0), 0) / masteryRows.length) * 10) / 10
      : 0;
  const daysToExam = Math.max(0, Math.ceil((new Date("2027-02-16").getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const nextLesson = lessons.find((l) => !lessonProgress[l.id]?.completed) || lessons[0];

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Home", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "subjects", label: "Subjects", icon: <BookOpen className="w-4 h-4" /> },
    { id: "exams", label: "Board Exams", icon: <FileText className="w-4 h-4" /> },
    { id: "tutor", label: "AI Tutor", icon: <Sparkles className="w-4 h-4" /> },
    { id: "resources", label: "CBSE PDFs", icon: <ExternalLink className="w-4 h-4" /> },
    { id: "analytics", label: "Progress", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 md:pb-10">
      {/* Sleek Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <button onClick={() => setActiveTab("dashboard")} className="flex items-center gap-2.5 text-left shrink-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shadow-indigo-600/20">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <div className="font-bold text-slate-900 text-sm leading-none">ArthaClass</div>
              <div className="text-[11px] text-slate-500 mt-0.5">CBSE XII · 2026–27</div>
            </div>
          </button>

          {/* Desktop Centered Pill Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === item.id
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Right Controls: Live Focus Timer Pill + Language + Profile */}
          <div className="flex items-center gap-2">
            {/* Compact Focus Timer */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs">
              <Clock className={`w-3.5 h-3.5 ${timerRunning ? "text-emerald-600 animate-pulse" : "text-slate-500"}`} />
              <span className="font-mono font-bold text-slate-800">{formatClock(timerSeconds)}</span>
              <button
                onClick={() => setTimerRunning((r) => !r)}
                className="p-1 rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
                title={timerRunning ? "Pause timer" : "Start focus timer"}
              >
                {timerRunning ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
              </button>
              {timerSeconds > 0 && (
                <button
                  onClick={handleSaveStudySession}
                  className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold"
                >
                  Save
                </button>
              )}
              {timerSavedMsg && <span className="text-[10px] text-emerald-600 font-semibold">{timerSavedMsg}</span>}
            </div>

            {/* Compact Language Switcher */}
            <div className="hidden sm:flex items-center bg-slate-100 rounded-lg p-0.5 text-[11px] font-semibold">
              {(["en", "hi", "ta"] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 rounded-md transition ${
                    lang === code ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {code === "en" ? "EN" : code === "hi" ? "हिं" : "த"}
                </button>
              ))}
            </div>

            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* HOME / DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Hero Next Best Action */}
            {nextLesson && (
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-indigo-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    NEXT BEST STEP · {nextLesson.estimated_minutes} MIN
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Hi {profile?.full_name?.split(" ")[0]}, ready to master {nextLesson.title}?
                  </h2>
                  <p className="text-sm text-indigo-200/90 max-w-xl">
                    {nextLesson.source_provenance} · Formatted CBSE tables, Working Notes &amp; exam value points.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      onClick={() => {
                        const ch = chapters.find((c) => c.id === nextLesson.chapter_id);
                        const sub = subjects.find((s) => s.id === ch?.subject_id);
                        if (sub) setSelectedSubject(sub);
                        setActiveLesson(nextLesson);
                        setActiveTab("subjects");
                      }}
                      className="px-5 py-2.5 bg-white text-indigo-950 text-sm font-bold rounded-xl hover:bg-indigo-50 transition inline-flex items-center gap-2 shadow-sm"
                    >
                      Continue Lesson <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveTab("exams")}
                      className="px-5 py-2.5 bg-white/10 text-white border border-white/20 text-sm font-semibold rounded-xl hover:bg-white/20 transition"
                    >
                      Take Board Mock
                    </button>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 flex items-center gap-4 shrink-0 border border-white/10">
                  <div className="bg-white rounded-full p-1">
                    <MasteryRing score={overallMastery} size={82} label="Mastery" />
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="text-indigo-200 font-medium">Goal: {profile?.target_score || 95}%</div>
                    <div className="font-bold text-white text-lg">{daysToExam} days</div>
                    <div className="text-[11px] text-indigo-200">to CBSE Boards</div>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Subject Pills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Your Class XII Subjects</h3>
                <button onClick={() => setActiveTab("subjects")} className="text-xs font-semibold text-indigo-600 hover:underline">
                  View all {subjects.length} →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {subjects.slice(0, 5).map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => {
                      setSelectedSubject(sub);
                      const firstCh = chapters.find((c) => c.subject_id === sub.id);
                      const firstLes = lessons.find((l) => l.chapter_id === firstCh?.id);
                      if (firstLes) setActiveLesson(firstLes);
                      setActiveTab("subjects");
                    }}
                    className="bg-white p-4 rounded-2xl border border-slate-200/90 hover:border-indigo-400 hover:shadow-sm transition text-left space-y-1.5"
                  >
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                      {sub.code} · {sub.cbse_code}
                    </span>
                    <div className="font-bold text-sm text-slate-900 truncate">{subjectName(sub)}</div>
                    <div className="text-[11px] text-slate-500">{sub.total_marks} Marks Theory</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Today's Study Plan */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    {t(lang, "todaysPlan")} ({adherencePct}% done)
                  </h3>
                </div>
                <button
                  onClick={handleRegeneratePlan}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 rounded-xl hover:bg-indigo-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reschedule
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {tasks.slice(0, 4).map((task) => (
                  <div
                    key={task.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                      task.status === "completed" ? "bg-emerald-50/60 border-emerald-200" : "bg-slate-50/70 border-slate-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-indigo-100 text-indigo-700">
                          {task.subject_code}
                        </span>
                        <span className="text-xs text-slate-500">{task.planned_minutes}m</span>
                      </div>
                      <div className="font-semibold text-sm text-slate-900 mt-1 truncate">{task.title}</div>
                    </div>
                    {task.status === "completed" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <button
                        onClick={() => handleCompleteTask(task)}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition shrink-0"
                      >
                        Done
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUBJECTS & LESSONS */}
        {activeTab === "subjects" && (
          <div className="space-y-5">
            {/* Horizontal Subject Switcher Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    setSelectedSubject(sub);
                    const subChapters = chapters.filter((c) => c.subject_id === sub.id);
                    const firstLes = lessons.find((l) => subChapters.some((c) => c.id === l.chapter_id));
                    setActiveLesson(firstLes || null);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition border ${
                    selectedSubject?.id === sub.id
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  {subjectName(sub)} ({sub.cbse_code})
                </button>
              ))}
            </div>

            {selectedSubject && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Chapter Roadmap Sidebar */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3 h-fit">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h3 className="font-bold text-sm text-slate-900">{subjectName(selectedSubject)}</h3>
                    {selectedSubject.syllabus_url && (
                      <a
                        href={selectedSubject.syllabus_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        Syllabus PDF <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {chapters
                    .filter((ch) => ch.subject_id === selectedSubject.id)
                    .map((ch) => (
                      <div key={ch.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                          <span>Unit {ch.order_index}</span>
                          <span className="text-indigo-600">{ch.weightage_marks} Marks</span>
                        </div>
                        <div className="font-semibold text-xs text-slate-900">{ch.title}</div>
                        <div className="space-y-1">
                          {lessons
                            .filter((l) => l.chapter_id === ch.id)
                            .map((l) => (
                              <button
                                key={l.id}
                                onClick={() => setActiveLesson(l)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition ${
                                  activeLesson?.id === l.id
                                    ? "bg-indigo-600 text-white shadow-xs"
                                    : "bg-white text-slate-700 border border-slate-200 hover:border-indigo-300"
                                }`}
                              >
                                <span className="truncate">{l.title}</span>
                                {lessonProgress[l.id]?.completed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                </div>

                {/* Clean Editorial Lesson Reader */}
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8">
                  {!activeLesson ? (
                    <div className="text-center py-16 text-slate-400 text-sm">
                      Choose a chapter lesson on the left to begin studying.
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <div className="text-xs font-semibold text-indigo-600">{activeLesson.source_provenance}</div>
                          <h2 className="text-2xl font-bold text-slate-900 mt-1">{activeLesson.title}</h2>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setTutorInput(`Explain "${activeLesson.title}" with a CBSE Board exam example`);
                              setActiveTab("tutor");
                            }}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 flex items-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Ask AI Tutor
                          </button>
                          <button
                            onClick={() => handleToggleLessonProgress(activeLesson, "bookmarked")}
                            className={`p-2 rounded-xl border ${
                              lessonProgress[activeLesson.id]?.bookmarked
                                ? "bg-amber-50 border-amber-300 text-amber-700"
                                : "bg-white border-slate-200 text-slate-500"
                            }`}
                          >
                            <Bookmark className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleLessonProgress(activeLesson, "completed")}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                              lessonProgress[activeLesson.id]?.completed
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-900 text-white hover:bg-indigo-600"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {lessonProgress[activeLesson.id]?.completed ? "Completed" : "Mark Complete"}
                          </button>
                        </div>
                      </div>

                      <MarkdownLesson content={activeLesson.content_markdown} />

                      {activeLesson.key_notes?.length > 0 && (
                        <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-5 space-y-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                            CBSE Marking Scheme Value Points
                          </div>
                          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                            {activeLesson.key_notes.map((n: string, i: number) => (
                              <li key={i}>{n}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {activeLesson.formulas?.length > 0 && (
                        <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 space-y-2.5">
                          <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">Formula Cheat-Sheet</div>
                          {activeLesson.formulas.map((f: any, i: number) => (
                            <div key={i} className="text-sm flex flex-col sm:flex-row sm:justify-between gap-1">
                              <span className="font-medium text-slate-200">{f.name}</span>
                              <code className="text-emerald-300 font-mono text-xs">{f.expression}</code>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BOARD EXAMS */}
        {activeTab === "exams" && (
          <div className="space-y-6">
            {!activeExamId && (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                    CBSE 2026–27 SQP Pattern
                  </span>
                  <h2 className="text-2xl font-bold text-slate-900 pt-1">CBSE Class XII Board Exam Simulator</h2>
                  <p className="text-sm text-slate-500">
                    Practice with Question Palette, Section filters, Mark for Review, live Supabase autosave &amp; step-wise rubric scoring.
                  </p>
                </div>
                <button
                  onClick={handleStartExam}
                  className="px-6 py-3 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 shadow-sm"
                >
                  Start Board Assessment ({questions.length} Questions)
                </button>

                {examAttempts.length > 0 && (
                  <div className="pt-5 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold uppercase text-slate-400">Your Recent Attempts</div>
                    {examAttempts.slice(0, 5).map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-sm p-3 rounded-xl bg-slate-50">
                        <span className="font-medium text-slate-700">Attempt #{a.id} · {a.status}</span>
                        <span className="font-bold text-indigo-700">
                          {a.total_score}/{a.max_score} ({a.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeExamId && !examResult && (
              <ExamSimulator
                attemptId={activeExamId}
                questions={questions}
                answers={examAnswers}
                savedAck={savedAck}
                remainingSec={examRemainingSec}
                onAnswerChange={handleAnswerChange}
                onFinalize={handleFinalizeExam}
              />
            )}

            {examResult && (
              <div className="space-y-4">
                <div className="bg-emerald-900 text-white rounded-2xl p-6 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-emerald-200 uppercase font-semibold">CBSE Rubric Evaluation Complete</div>
                    <div className="text-3xl font-bold mt-1">
                      {examResult.total_score} / {examResult.max_score} ({examResult.percentage}%)
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveExamId(null);
                      setExamResult(null);
                    }}
                    className="px-4 py-2 bg-white text-emerald-900 text-sm font-bold rounded-xl"
                  >
                    Done
                  </button>
                </div>
                {(examResult.results || []).map((r: any, i: number) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="uppercase text-slate-500">Q{i + 1} · {r.question_type}</span>
                      <span className="text-indigo-700">{r.marks_awarded} / {r.max_marks} marks</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{r.prompt}</p>
                    <p className="text-xs text-emerald-700 font-medium">{r.evaluation_feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* LIVE GROQ AI TUTOR */}
        {activeTab === "tutor" && (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs flex flex-col h-[76vh] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">ArthaClass AI Tutor</div>
                  <div className="text-[11px] text-slate-500">Powered by Llama 3.3 70B · Grounded in CBSE 2026–27</div>
                </div>
              </div>
              <div className="flex gap-1 bg-slate-200/70 p-1 rounded-xl">
                <button
                  onClick={() => setTutorMode("explain")}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${tutorMode === "explain" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"}`}
                >
                  Explain
                </button>
                <button
                  onClick={() => setTutorMode("hint")}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${tutorMode === "hint" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"}`}
                >
                  Step Hint
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {tutorHistory.length === 0 && (
                <div className="text-center py-12 space-y-4">
                  <p className="text-sm font-medium text-slate-600">Ask any Class XII Commerce doubt — get step-by-step CBSE answers.</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      "Explain P&L Appropriation Account with a Journal Entry",
                      "How do I calculate Primary Deficit in Economics?",
                      "Difference between WHERE and HAVING in SQL (IP 065)",
                    ].map((p) => (
                      <button
                        key={p}
                        onClick={() => setTutorInput(p)}
                        className="px-3.5 py-2 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-xl hover:bg-indigo-100 transition"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {tutorHistory.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                      m.role === "user"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-50 text-slate-800 border border-slate-200"
                    }`}
                  >
                    {m.role === "user" ? m.content : <MarkdownLesson content={m.content} />}
                    {m.sources?.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                        Source: {m.sources[0].title} ({m.sources[0].provenance})
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {tutorSending && (
                <div className="text-xs text-slate-400 animate-pulse">ArthaClass AI is thinking...</div>
              )}
            </div>

            <form onSubmit={handleSendTutor} className="p-3.5 border-t border-slate-100 flex gap-2 bg-white">
              <input
                type="text"
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder={t(lang, "askTutor")}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={tutorSending}
                className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </div>
        )}

        {/* OFFICIAL CBSE / NCERT PDFs */}
        {activeTab === "resources" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Official CBSE (2026–27) &amp; NCERT Library</h2>
              <p className="text-sm text-slate-500">Direct links to official syllabus PDFs, SQP papers &amp; NCERT textbooks.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {resources.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 hover:border-indigo-400 hover:shadow-sm transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                      {res.resource_type.replace("_", " ")} · {res.source_org}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 mt-2">{res.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{res.description}</p>
                  </div>
                  <div className="text-xs font-bold text-indigo-600 flex items-center gap-1">
                    Open Official PDF <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* PROGRESS / ANALYTICS */}
        {activeTab === "analytics" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Mastery &amp; Progress</h2>
              <p className="text-sm text-slate-500">Transparent CBSE readiness: M = 0.40A + 0.25R + 0.20C + 0.15T</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
              {masteryRows.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Mark a lesson complete or submit a Board Exam to track your chapter mastery here.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                    <tr>
                      <th className="p-4">Chapter</th>
                      <th className="p-4">Mastery</th>
                      <th className="p-4">Accuracy</th>
                      <th className="p-4">Retention</th>
                      <th className="p-4">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {masteryRows.map((m) => (
                      <tr key={m.id}>
                        <td className="p-4 font-semibold text-slate-900">{m.subject_code} · {m.chapter_title}</td>
                        <td className="p-4 font-bold text-emerald-600">{m.mastery_score}%</td>
                        <td className="p-4 text-slate-600">{m.accuracy_score}%</td>
                        <td className="p-4 text-slate-600">{m.retention_score}%</td>
                        <td className="p-4 text-slate-600">{m.completion_score}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 py-2 px-1">
        {navItems.slice(0, 5).map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
              activeTab === item.id ? "text-indigo-600" : "text-slate-500"
            }`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
