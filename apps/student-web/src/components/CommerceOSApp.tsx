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
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  FileText,
  Bookmark,
  Check,
  Globe,
  RefreshCw,
  ExternalLink,
  LogOut,
  Database,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { computeMastery, evaluateQuestion } from "@/lib/evaluator";
import { Lang, t } from "@/lib/i18n";
import MarkdownLesson from "@/components/MarkdownLesson";
import MasteryRing from "@/components/MasteryRing";
import OnboardingWizard from "@/components/OnboardingWizard";

type TabId = "dashboard" | "subjects" | "resources" | "exams" | "tutor" | "analytics";

export default function CommerceOSApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Auth form state (Real Supabase Auth — zero mock login)
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Real Supabase data state
  const [subjects, setSubjects] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [masteryRows, setMasteryRows] = useState<any[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Record<number, any>>({});
  const [examAttempts, setExamAttempts] = useState<any[]>([]);

  // UI selection state
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [activeLesson, setActiveLesson] = useState<any>(null);

  // Study Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerSavedMsg, setTimerSavedMsg] = useState<string | null>(null);

  // Active Exam state
  const [activeExamId, setActiveExamId] = useState<number | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<number, string>>({});
  const [savedAck, setSavedAck] = useState<Record<number, string>>({});
  const [examResult, setExamResult] = useState<any>(null);
  const [examRemainingSec, setExamRemainingSec] = useState<number>(1200);

  // AI Tutor state
  const [tutorHistory, setTutorHistory] = useState<any[]>([]);
  const [tutorInput, setTutorInput] = useState("");
  const [tutorMode, setTutorMode] = useState<"explain" | "hint">("explain");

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

    // Ensure student profile exists in Supabase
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

    // Load or generate deterministic study tasks in Supabase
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

    // Load mastery, lesson progress, and exam attempts from Supabase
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
    setTimerSavedMsg(`Saved ${mins} min to Supabase`);
    setTimeout(() => setTimerSavedMsg(null), 3000);
  };

  const handleCompleteTask = async (task: any) => {
    const { data } = await supabase
      .from("study_tasks")
      .update({ status: "completed", actual_minutes: task.planned_minutes, completed_at: new Date().toISOString() })
      .eq("id", task.id)
      .select()
      .single();
    if (data) {
      setTasks((prev) => prev.map((tk) => (tk.id === task.id ? data : tk)));
    }
  };

  const handleRegeneratePlan = async () => {
    if (!session?.user) return;
    const today = new Date().toISOString().slice(0, 10);
    const subById = Object.fromEntries(subjects.map((s) => [s.id, s]));
    const nextChapters = chapters.slice(0, 4);
    const newTasks = nextChapters.map((ch, i) => ({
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
    if (data) {
      setLessonProgress((prev) => ({ ...prev, [lesson.id]: data }));
    }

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
        if (mData) {
          setMasteryRows((prev) => {
            const others = prev.filter((x) => x.chapter_id !== ch.id);
            return [...others, mData];
          });
        }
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
    if (!error) {
      setSavedAck((prev) => ({ ...prev, [questionId]: new Date().toLocaleTimeString() }));
    }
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

  const handleSendTutor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorInput.trim()) return;
    const query = tutorInput.trim();
    setTutorInput("");

    // Grounded retrieval against real Supabase lessons
    const terms = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const ranked = [...lessons]
      .map((l) => {
        const hay = `${l.title} ${l.content_markdown} ${(l.key_notes || []).join(" ")}`.toLowerCase();
        const score = terms.reduce((acc, term) => acc + (hay.includes(term) ? 1 : 0), 0);
        return { l, score };
      })
      .sort((a, b) => b.score - a.score);

    const best = ranked[0]?.l;
    let answer = "";
    const sources: any[] = [];
    if (best) {
      sources.push({ title: best.title, provenance: best.source_provenance, version: best.version });
      if (tutorMode === "hint") {
        answer = `**Progressive Hint (${lang.toUpperCase()})**\nFocus on **${best.title}**.\n1. Key concept: ${(best.key_notes || [])[0] || "Apply the NCERT definition."}\n2. Try solving the next step and verify with the CBSE formula.`;
      } else {
        const notes = (best.key_notes || []).map((n: string) => `• ${n}`).join("\n");
        const forms = (best.formulas || []).map((f: any) => `• **${f.name}**: \`${f.expression}\``).join("\n");
        answer = `**Grounded CBSE Explanation — ${best.title}**\n\n${notes}${forms ? `\n\n**Formulas:**\n${forms}` : ""}`;
      }
    } else {
      answer = "No matching lesson found in the CBSE 2026–27 repository yet.";
    }

    setTutorHistory((prev) => [
      ...prev,
      { role: "user", content: query, sources: [] },
      { role: "assistant", content: answer, sources },
    ]);
  };

  const handlePublishLesson = async (lessonId: number, status: string) => {
    const { data } = await supabase
      .from("lessons")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", lessonId)
      .select()
      .single();
    if (data) {
      setLessons((prev) => prev.map((l) => (l.id === lessonId ? data : l)));
    }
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
          <p className="text-sm font-medium text-slate-600">Connecting to Supabase Cloud (ap-south-1)...</p>
        </div>
      </div>
    );
  }

  // REAL SUPABASE AUTH GATE (No mock/demo auto-login)
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">ArthaClass</h1>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Database className="w-3 h-3 text-emerald-600" />
                CBSE Class XII Commerce (2026–27) · Master Clearly
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setAuthMode("signup")}
              className={`py-2 text-xs font-semibold rounded-md transition ${
                authMode === "signup" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              Create Student Account
            </button>
            <button
              onClick={() => setAuthMode("signin")}
              className={`py-2 text-xs font-semibold rounded-md transition ${
                authMode === "signin" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dheena Dhayalan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">{authError}</div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {authBusy ? "Please wait..." : authMode === "signup" ? "Create Account & Enter Platform" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Guided 2-Step Onboarding Wizard for new Class XII students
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
  const daysToExam = Math.max(
    0,
    Math.ceil((new Date("2027-02-16").getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: t(lang, "navDashboard"), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "subjects", label: t(lang, "navSubjects"), icon: <BookOpen className="w-4 h-4" /> },
    { id: "resources", label: "Official CBSE / NCERT", icon: <ExternalLink className="w-4 h-4" /> },
    { id: "exams", label: t(lang, "navExams"), icon: <FileText className="w-4 h-4" /> },
    { id: "tutor", label: t(lang, "navTutor"), icon: <MessageSquare className="w-4 h-4" /> },
    { id: "analytics", label: t(lang, "navAnalytics"), icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const nextLesson = lessons.find((l) => !lessonProgress[l.id]?.completed) || lessons[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight leading-tight">ArthaClass</h1>
            <span className="text-[11px] text-indigo-300 font-medium">Class XII Commerce · 2026–27</span>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                activeTab === item.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Globe className="w-3.5 h-3.5" />
            <span>Language / भाषा / மொழி</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { code: "en", label: "EN" },
                { code: "hi", label: "हिन्दी" },
                { code: "ta", label: "தமிழ்" },
              ] as const
            ).map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`py-1.5 rounded text-xs font-semibold transition ${
                  lang === l.code ? "bg-indigo-500 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <div className="text-xs text-slate-400 truncate">
              <div className="font-medium text-slate-200 truncate">{profile?.full_name || "Student"}</div>
              <div className="truncate">{session.user.email}</div>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-1.5 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-rose-600"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {/* DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {t(lang, "welcomeBack")}, {profile?.full_name?.split(" ")[0]}
                </h2>
                <p className="text-sm text-slate-500">
                  CBSE Class XII Commerce (2026–27) · Synced with Supabase PostgreSQL (RLS enabled)
                </p>
              </div>
              <button
                onClick={() => setActiveTab("resources")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700"
              >
                <ExternalLink className="w-4 h-4" />
                Official CBSE 2026–27 PDFs
              </button>
            </div>

            {/* Hero Next Best Action Card */}
            {nextLesson && (
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    RECOMMENDED NEXT STEP · {nextLesson.estimated_minutes} MIN
                  </div>
                  <h3 className="text-xl font-bold leading-snug">{nextLesson.title}</h3>
                  <p className="text-xs text-indigo-200/90 max-w-xl">
                    {nextLesson.source_provenance} · Includes formatted CBSE Journal/Conversion tables &amp; exam value points.
                  </p>
                  <div className="pt-2">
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
                      <BookOpen className="w-4 h-4" />
                      Start Studying Now
                    </button>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-4 flex items-center gap-4 shrink-0 border border-white/10">
                  <div className="bg-white rounded-full p-1">
                    <MasteryRing score={overallMastery} size={80} label="Mastery" />
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="text-indigo-200 font-medium">Target: {profile?.target_score || 95}%</div>
                    <div className="font-bold text-white text-base">{daysToExam} days left</div>
                    <div className="text-[11px] text-indigo-200">CBSE Boards · Feb 2027</div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">{t(lang, "daysToExam")}</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">{daysToExam}</div>
                <div className="text-xs text-indigo-600 mt-1">CBSE Boards: Feb 16, 2027</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">{t(lang, "overallMastery")}</div>
                <div className="mt-1 text-2xl font-bold text-emerald-600">{overallMastery}%</div>
                <div className="text-[11px] text-slate-400 mt-1">{t(lang, "masteryFormula")}</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">{t(lang, "planAdherence")}</div>
                <div className="mt-1 text-2xl font-bold text-indigo-600">{adherencePct}%</div>
                <div className="text-xs text-slate-500 mt-1">
                  {completedTasks}/{tasks.length} tasks done
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
                  <span>{t(lang, "studyTimer")}</span>
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-slate-900">{formatClock(timerSeconds)}</div>
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    onClick={() => setTimerRunning((r) => !r)}
                    className="px-2.5 py-1 bg-indigo-600 text-white rounded text-xs font-medium flex items-center gap-1"
                  >
                    {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {timerRunning ? "Pause" : "Start"}
                  </button>
                  {timerSeconds > 0 && (
                    <button
                      onClick={handleSaveStudySession}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-medium"
                    >
                      Save
                    </button>
                  )}
                  {timerSeconds > 0 && (
                    <button
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(0);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {timerSavedMsg && <div className="text-[11px] text-emerald-600 mt-1">{timerSavedMsg}</div>}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  {t(lang, "todaysPlan")}
                </h3>
                <button
                  onClick={handleRegeneratePlan}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t(lang, "recalculatePlan")}
                </button>
              </div>
              <div className="space-y-2.5">
                {tasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                      task.status === "completed" ? "bg-emerald-50/60 border-emerald-200" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-indigo-100 text-indigo-700">
                          {task.subject_code}
                        </span>
                        <span className="text-xs text-slate-500 capitalize">{task.task_type}</span>
                        <span className="text-xs text-slate-400">· {task.planned_minutes} min</span>
                      </div>
                      <div className="font-medium text-sm text-slate-900 mt-1">{task.title}</div>
                    </div>
                    {task.status === "completed" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        {t(lang, "completed")}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleCompleteTask(task)}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-indigo-600 hover:text-white"
                      >
                        {t(lang, "markComplete")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* OFFICIAL CBSE / NCERT INTERNET RESOURCES TAB */}
        {activeTab === "resources" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Official CBSE (2026–27) & NCERT Resources</h2>
              <p className="text-sm text-slate-500">
                Verified links pulled directly from <code className="text-indigo-600">cbseacademic.nic.in</code> and{" "}
                <code className="text-indigo-600">ncert.nic.in</code>, stored in Supabase.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resources.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white rounded-xl border border-slate-200 p-5 hover:border-indigo-400 hover:shadow-sm transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold uppercase">
                        {res.resource_type.replace("_", " ")}
                      </span>
                      <span className="text-slate-400">{res.source_org} · {res.academic_session}</span>
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-2">{res.title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{res.description}</p>
                  </div>
                  <div className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                    <span>Open Official Document</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* SUBJECTS & LESSONS TAB */}
        {activeTab === "subjects" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">{t(lang, "navSubjects")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    setSelectedSubject(sub);
                    setActiveLesson(null);
                  }}
                  className={`text-left p-4 rounded-xl border transition ${
                    selectedSubject?.id === sub.id
                      ? "bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500"
                      : "bg-white border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-slate-100 text-slate-700">
                      {sub.code} ({sub.cbse_code})
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {sub.is_optional_math ? "Optional" : "Core"} · {sub.total_marks}m
                    </span>
                  </div>
                  <div className="mt-2 font-semibold text-slate-900">{subjectName(sub)}</div>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{sub.description}</p>
                </button>
              ))}
            </div>

            {selectedSubject && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">{subjectName(selectedSubject)}</h3>
                    {selectedSubject.syllabus_url && (
                      <a
                        href={selectedSubject.syllabus_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        Syllabus PDF <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {chapters
                    .filter((ch) => ch.subject_id === selectedSubject.id)
                    .map((ch) => (
                      <div key={ch.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Unit {ch.order_index}</span>
                          <span>{ch.weightage_marks} marks</span>
                        </div>
                        <div className="font-medium text-sm text-slate-900">{ch.title}</div>
                        <div className="space-y-1">
                          {lessons
                            .filter((l) => l.chapter_id === ch.id && l.status === "published")
                            .map((l) => (
                              <button
                                key={l.id}
                                onClick={() => setActiveLesson(l)}
                                className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium flex items-center justify-between ${
                                  activeLesson?.id === l.id
                                    ? "bg-indigo-600 text-white"
                                    : "bg-white text-indigo-700 border border-indigo-100 hover:bg-indigo-50"
                                }`}
                              >
                                <span className="truncate">{l.title}</span>
                                <span>{l.estimated_minutes}m</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                </div>

                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
                  {!activeLesson ? (
                    <div className="text-center py-12 text-slate-400 text-sm">Select a lesson to view NCERT notes & formulas.</div>
                  ) : (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                          <div className="text-xs font-medium text-indigo-600">
                            {activeLesson.source_provenance} · v{activeLesson.version}
                          </div>
                          <h3 className="text-xl font-bold text-slate-900 mt-1">{activeLesson.title}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleLessonProgress(activeLesson, "bookmarked")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 ${
                              lessonProgress[activeLesson.id]?.bookmarked
                                ? "bg-amber-50 border-amber-300 text-amber-700"
                                : "bg-white border-slate-300 text-slate-600"
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            {lessonProgress[activeLesson.id]?.bookmarked ? "Bookmarked" : "Bookmark"}
                          </button>
                          <button
                            onClick={() => handleToggleLessonProgress(activeLesson, "completed")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                              lessonProgress[activeLesson.id]?.completed
                                ? "bg-emerald-600 text-white"
                                : "bg-indigo-600 text-white hover:bg-indigo-700"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {lessonProgress[activeLesson.id]?.completed ? "Completed" : "Mark Complete"}
                          </button>
                        </div>
                      </div>
                      <MarkdownLesson content={activeLesson.content_markdown} />
                      {activeLesson.key_notes?.length > 0 && (
                        <div className="bg-indigo-50/70 border border-indigo-100 rounded-lg p-4 space-y-2">
                          <div className="text-xs font-bold uppercase text-indigo-800">CBSE Value Points</div>
                          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                            {activeLesson.key_notes.map((n: string, i: number) => (
                              <li key={i}>{n}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {activeLesson.formulas?.length > 0 && (
                        <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-2">
                          <div className="text-xs font-bold uppercase text-indigo-300">Formula Library</div>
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

        {/* EXAMS TAB */}
        {activeTab === "exams" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{t(lang, "navExams")}</h2>
              <p className="text-sm text-slate-500">
                Real Supabase persistence · Autosave · Deterministic Accountancy & CBSE Rubric Evaluation
              </p>
            </div>

            {!activeExamId && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="font-bold text-slate-900">
                  CBSE Class XII Commerce — Official SQP Pattern Assessment (2026–27)
                </h3>
                <p className="text-sm text-slate-600">
                  Includes Accountancy MCQ & Partnership Numerical, Business Studies Case Study, and Economics National Income Numerical.
                </p>
                <button
                  onClick={handleStartExam}
                  className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
                >
                  {t(lang, "startMock")} ({questions.length} Questions)
                </button>

                {examAttempts.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold uppercase text-slate-500">Your Past Attempts (Supabase)</div>
                    {examAttempts.slice(0, 5).map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-xs p-2.5 rounded bg-slate-50">
                        <span>Attempt #{a.id} · {a.status}</span>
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
              <div className="space-y-4">
                <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between sticky top-2 z-10">
                  <div className="text-sm font-semibold">Attempt #{activeExamId} (Supabase Live)</div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono font-bold text-amber-300">{formatClock(examRemainingSec)}</span>
                    <button
                      onClick={handleFinalizeExam}
                      className="px-4 py-1.5 bg-emerald-500 text-white text-sm font-semibold rounded-lg hover:bg-emerald-600"
                    >
                      {t(lang, "submitExam")}
                    </button>
                  </div>
                </div>
                {questions.map((q, idx) => (
                  <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-600 uppercase">
                        Q{idx + 1} · {q.question_type} ({q.marks}m) · {q.source_provenance}
                      </span>
                      {savedAck[q.id] && (
                        <span className="text-emerald-600 flex items-center gap-1 font-medium">
                          <Check className="w-3.5 h-3.5" /> Saved ({savedAck[q.id]})
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                    {q.question_type === "mcq" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(q.options || []).map((opt: any) => (
                          <button
                            key={opt.id}
                            onClick={() => handleAnswerChange(q.id, opt.id)}
                            className={`text-left p-3 rounded-lg border text-sm ${
                              examAnswers[q.id] === opt.id
                                ? "bg-indigo-50 border-indigo-600 font-medium"
                                : "bg-slate-50 border-slate-200"
                            }`}
                          >
                            <span className="font-bold mr-2">{opt.id}.</span>
                            {opt.text}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        value={examAnswers[q.id] || ""}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                        placeholder="Write step-wise workings & final answer (autosaves to Supabase)..."
                        className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {examResult && (
              <div className="space-y-4">
                <div className="bg-emerald-900 text-white rounded-xl p-6 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-emerald-200 uppercase">Saved to Supabase · Attempt #{examResult.id}</div>
                    <div className="text-3xl font-bold mt-1">
                      {examResult.total_score} / {examResult.max_score} ({examResult.percentage}%)
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveExamId(null);
                      setExamResult(null);
                    }}
                    className="px-4 py-2 bg-white text-emerald-900 text-sm font-semibold rounded-lg"
                  >
                    Back to Exams
                  </button>
                </div>
                {(examResult.results || []).map((r: any, i: number) => (
                  <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Q{i + 1} · {r.question_type}</span>
                      <span className="text-indigo-700">{r.marks_awarded} / {r.max_marks} marks</span>
                    </div>
                    <p className="text-sm font-medium">{r.prompt}</p>
                    <p className="text-xs text-emerald-700">{r.evaluation_feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI TUTOR TAB */}
        {activeTab === "tutor" && (
          <div className="bg-white rounded-xl border border-slate-200 flex flex-col h-[75vh]">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Grounded CBSE AI Tutor (Supabase Repository)
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setTutorMode("explain")}
                  className={`px-3 py-1 rounded text-xs font-medium ${tutorMode === "explain" ? "bg-indigo-600 text-white" : "bg-slate-100"}`}
                >
                  {t(lang, "explainMode")}
                </button>
                <button
                  onClick={() => setTutorMode("hint")}
                  className={`px-3 py-1 rounded text-xs font-medium ${tutorMode === "hint" ? "bg-indigo-600 text-white" : "bg-slate-100"}`}
                >
                  {t(lang, "hintMode")}
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {tutorHistory.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-xl p-3.5 text-sm whitespace-pre-line ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"}`}>
                    <div>{m.content}</div>
                    {m.sources?.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                        Source: {m.sources[0].title} ({m.sources[0].provenance})
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendTutor} className="p-3 border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder={t(lang, "askTutor")}
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg">
                {t(lang, "send")}
              </button>
            </form>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{t(lang, "navAnalytics")}</h2>
              <p className="text-sm text-slate-500">Formula: {t(lang, "masteryFormula")} (Persisted in Supabase)</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {masteryRows.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Complete a lesson or take an exam to generate your live mastery analytics in Supabase.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                    <tr>
                      <th className="p-3.5">Chapter</th>
                      <th className="p-3.5">Mastery (M)</th>
                      <th className="p-3.5">A (40%)</th>
                      <th className="p-3.5">R (25%)</th>
                      <th className="p-3.5">C (20%)</th>
                      <th className="p-3.5">T (15%)</th>
                      <th className="p-3.5">Signals</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {masteryRows.map((m) => (
                      <tr key={m.id}>
                        <td className="p-3.5 font-medium">{m.subject_code} · {m.chapter_title}</td>
                        <td className="p-3.5 font-bold text-emerald-600">{m.mastery_score}%</td>
                        <td className="p-3.5">{m.accuracy_score}%</td>
                        <td className="p-3.5">{m.retention_score}%</td>
                        <td className="p-3.5">{m.completion_score}%</td>
                        <td className="p-3.5">{m.transfer_score}%</td>
                        <td className="p-3.5 text-xs text-slate-500">{m.evidence_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
