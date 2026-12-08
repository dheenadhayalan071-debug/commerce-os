"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { CHAPTERS } from "@/content/chapters";
import { ALL_CARDS } from "@/content/flashcards";
import type { Question } from "@/content/types";
import {
  accuracyTrend,
  chapterStats,
  dueCardList,
  type AttemptLite,
  readiness,
  streakDays,
  timeBySubject,
  weeklyMinutes,
  type ChapterStat,
} from "./analytics";
import { buildWeeklyPlan, type PlannedTask } from "./plan";
import { review, type CardSchedule, type Rating } from "./srs";
import { todayKey, uid } from "./utils";

/* --------------------------------- types --------------------------------- */

export interface Profile {
  id: string;
  full_name: string | null;
  ui_language: string;
  target_score: number;
  exam_date: string;
  daily_study_minutes: number;
  selected_subject_codes: string[] | null;
  onboarding_completed: boolean;
}

export interface LessonState {
  chapter_key: string;
  completed: boolean;
  bookmarked: boolean;
}

export interface StoredCard extends CardSchedule {
  card_key: string;
  subject_code: string | null;
  chapter_key: string | null;
  front: string;
  back: string;
}

export interface StudyTask {
  id: number | string;
  subject_code: string;
  chapter_key: string | null;
  task_type: string;
  title: string;
  scheduled_date: string;
  planned_minutes: number;
  actual_minutes?: number | null;
  status: "pending" | "completed" | string;
  completed_at?: string | null;
}

export interface RoadmapTaskInput {
  subject_code: string;
  chapter_key: string;
  task_type: string;
  title: string;
  scheduled_date: string;
  planned_minutes: number;
}

export interface StudySession {
  id: number | string;
  duration_minutes: number;
  subject_code: string | null;
  chapter_key: string | null;
  created_at: string;
}

export interface ExamAttempt {
  id: number | string;
  title: string;
  total_score: number | null;
  max_score: number | null;
  percentage: number | null;
  status: string;
  started_at: string;
  submitted_at: string | null;
  results?: any;
  answers?: any;
  duration_seconds?: number | null;
}

export type Attempt = AttemptLite & { id: number | string; question_key: string };

type Toast = { id: number; title: string; kind: "success" | "error" | "info" };

interface Ctx {
  status: "loading" | "ready" | "anon";
  preview: boolean;
  session: Session | null;
  user: { id: string; email?: string } | null;
  profile: Profile | null;
  subjects: string[];
  lessonState: Record<string, LessonState>;
  notes: Record<string, string>;
  cards: Record<string, StoredCard>;
  attempts: Attempt[];
  sessions: StudySession[];
  tasks: StudyTask[];
  exams: ExamAttempt[];
  stats: Record<string, ChapterStat>;
  readinessScore: number;
  perSubject: { code: string; score: number; completed: number; total: number; masteryPct: number }[];
  streak: number;
  minutesToday: number;
  dueCards: StoredCard[];
  weekly: { date: string; minutes: number }[];
  subjectTime: { code: string; minutes: number }[];
  trend: { date: string; total: number; accuracy: number }[];
  toasts: Toast[];
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  enterPreview: () => void;
  exitPreview: () => void;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  toggleLessonComplete: (chapterKey: string) => Promise<void>;
  toggleBookmark: (chapterKey: string) => Promise<void>;
  markOpened: (chapterKey: string) => void;
  saveNote: (chapterKey: string, body: string) => void;
  recordAttempt: (q: Question, isCorrect: boolean, marks: number, seconds: number, answer?: string) => Promise<void>;
  reviewFlashcard: (cardKey: string, rating: Rating) => Promise<void>;
  logStudySession: (minutes: number, subjectCode?: string | null, chapterKey?: string | null) => Promise<void>;
  addTask: (task: { title: string; subject_code: string; chapter_key?: string | null; planned_minutes: number; scheduled_date: string; task_type?: string }) => Promise<void>;
  completeTask: (task: StudyTask) => Promise<void>;
  toggleTask: (task: StudyTask) => Promise<void>;
  deleteTask: (task: StudyTask) => Promise<void>;
  generatePlan: () => Promise<void>;
  syncRoadmap: (plan: RoadmapTaskInput[]) => Promise<{ written: number }>;
  saveExam: (payload: { title: string; answers: Record<string, string>; results: any; score: number; max: number; seconds: number; startedAt: string }) => Promise<void>;
  toast: (title: string, kind?: Toast["kind"]) => void;
  refresh: () => Promise<void>;
  /** Non-fatal cloud sync problem, surfaced as a banner instead of failing silently. */
  loadError: string | null;
  dismissLoadError: () => void;
}

const StudentContext = createContext<Ctx | null>(null);

const PREVIEW_KEY = "artha.preview";
/**
 * Mirror of the preview flag as a cookie. Kept because a server-side gate (or any future
 * edge function) reads it; the shell's own gate is client-side — see `(app)/layout.tsx`
 * for why an Edge middleware cannot ship through Vercel services.
 */
const PREVIEW_COOKIE = "artha_preview";

function setPreviewCookie(on: boolean) {
  if (typeof document === "undefined") return;
  document.cookie = `${PREVIEW_COOKIE}=${on ? "1" : ""}; path=/; max-age=${on ? 60 * 60 * 24 * 7 : 0}; samesite=lax`;
}
const DEFAULT_SUBJECTS = ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"];
const localKey = (userId: string, table: string) => `artha.local.${userId}.${table}`;

function readLocal<T>(userId: string, table: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(localKey(userId, table));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(userId: string, table: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(localKey(userId, table), JSON.stringify(value));
  } catch {
    /* storage full — ignore */
  }
}

export function defaultProfile(id: string): Profile {
  return {
    id,
    full_name: null,
    ui_language: "en",
    target_score: 95,
    exam_date: "2027-02-16",
    daily_study_minutes: 180,
    selected_subject_codes: DEFAULT_SUBJECTS,
    // A fresh browser has not walked the set-up journey yet — the diagnostic redirects there.
    onboarding_completed: false,
  };
}

/* -------------------------------- provider -------------------------------- */

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Ctx["status"]>("loading");
  const [preview, setPreview] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lessonState, setLessonState] = useState<Record<string, LessonState>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [cards, setCards] = useState<Record<string, StoredCard>>({});
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [exams, setExams] = useState<ExamAttempt[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const bootedRef = useRef<string | null>(null);

  const userId = preview ? "preview" : session?.user?.id ?? null;

  const toast = useCallback((title: string, kind: Toast["kind"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, title, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const loadLocal = useCallback((id: string) => {
    setProfile(readLocal<Profile | null>(id, "profile", null) ?? { ...defaultProfile(id), full_name: "Preview Student" });
    const ls = readLocal<LessonState[]>(id, "lesson_state", []);
    setLessonState(Object.fromEntries(ls.map((l) => [l.chapter_key, l])));
    setNotes(readLocal<Record<string, string>>(id, "notes", {}));
    const cd = readLocal<StoredCard[]>(id, "cards", []);
    setCards(Object.fromEntries(cd.map((c) => [c.card_key, c])));
    setAttempts(readLocal<Attempt[]>(id, "attempts", []));
    setSessions(readLocal<StudySession[]>(id, "sessions", []));
    setTasks(readLocal<StudyTask[]>(id, "tasks", []));
    setExams(readLocal<ExamAttempt[]>(id, "exams", []));
  }, []);

  const loadRemote = useCallback(async (uidStr: string, email?: string) => {
    const results = await (async () => {
      try {
        return await Promise.all([
          supabase.from("student_profiles").select("*").eq("id", uidStr).maybeSingle(),
          supabase.from("lesson_state").select("*").eq("user_id", uidStr).limit(500),
        supabase.from("notes").select("*").eq("user_id", uidStr).limit(500),
        supabase.from("flashcards").select("*").eq("user_id", uidStr).limit(2000),
        supabase.from("question_attempts").select("*").eq("user_id", uidStr).order("created_at", { ascending: false }).limit(600),
        supabase.from("study_sessions").select("*").eq("user_id", uidStr).order("created_at", { ascending: false }).limit(400),
        supabase.from("study_tasks").select("*").eq("user_id", uidStr).order("scheduled_date").limit(800),
          supabase.from("exam_attempts").select("*").eq("user_id", uidStr).order("started_at", { ascending: false }).limit(30),
        ]);
      } catch {
        return null;
      }
    })();

    if (!results) {
      setLoadError("Cloud sync is unreachable. New progress may not be saved until you reconnect.");
      return;
    }
    const [pRes, lRes, nRes, cRes, aRes, sRes, tRes, eRes] = results;

    const firstError = pRes.error ?? lRes.error ?? nRes.error ?? cRes.error ?? aRes.error ?? sRes.error ?? tRes.error ?? eRes.error;
    if (firstError) {
      const offline = /fetch|network|timeout|load failed/i.test(firstError.message);
      setLoadError(
        offline
          ? "Cloud sync is unreachable. New progress may not be saved until you reconnect."
          : `Some progress could not be loaded (${firstError.message}).`
      );
    } else {
      setLoadError(null);
    }

    let prof = pRes.data as Profile | null;
    if (!prof) {
      const seed = {
        id: uidStr,
        full_name: email?.split("@")[0] ?? "Student",
        ui_language: "en",
        target_score: 95,
        exam_date: "2027-02-16",
        daily_study_minutes: 180,
        selected_subject_codes: DEFAULT_SUBJECTS,
        // A brand-new sign-up walks the set-up journey before the diagnostic.
        onboarding_completed: false,
      };
      const { data } = await supabase.from("student_profiles").upsert(seed, { onConflict: "id" }).select().single();
      prof = (data as Profile) ?? ({ ...seed, selected_subject_codes: DEFAULT_SUBJECTS } as Profile);
    }
    setProfile(prof);
    setLessonState(Object.fromEntries(((lRes.data ?? []) as LessonState[]).map((l) => [l.chapter_key, l])));

    const noteMap: Record<string, string> = {};
    ((nRes.data ?? []) as { chapter_key: string; body: string }[]).forEach((n) => (noteMap[n.chapter_key] = n.body));
    setNotes(noteMap);

    const cardMap: Record<string, StoredCard> = {};
    ((cRes.data ?? []) as any[]).forEach((c) => {
      cardMap[c.card_key] = {
        card_key: c.card_key,
        subject_code: c.subject_code,
        chapter_key: c.chapter_key,
        front: c.front,
        back: c.back,
        ease: Number(c.ease),
        intervalDays: c.interval_days,
        reps: c.reps,
        lapses: c.lapses,
        dueAt: c.due_at,
        lastReviewedAt: c.last_reviewed_at,
      };
    });
    setCards(cardMap);

    setAttempts(
      ((aRes.data ?? []) as any[]).map((a) => ({
        id: a.id,
        question_key: a.question_key,
        subject_code: a.subject_code,
        chapter_key: a.chapter_key,
        is_correct: a.is_correct,
        marks_awarded: a.marks_awarded,
        max_marks: a.max_marks,
        created_at: a.created_at,
        time_spent_seconds: a.time_spent_seconds,
      }))
    );
    setSessions((sRes.data ?? []) as StudySession[]);
    setTasks((tRes.data ?? []) as StudyTask[]);
    setExams((eRes.data ?? []) as ExamAttempt[]);
  }, []);

  const bootstrap = useCallback(
    async (s: Session | null) => {
      // A real session always wins over preview mode.
      if (s?.user && typeof window !== "undefined") {
        window.localStorage.removeItem(PREVIEW_KEY);
        setPreviewCookie(false);
      }
      const isPreview = typeof window !== "undefined" && window.localStorage.getItem(PREVIEW_KEY) === "1";
      // getSession() and onAuthStateChange both fire on mount; load once per identity.
      const identity = isPreview ? "preview" : s?.user ? `user:${s.user.id}` : "anon";
      if (bootedRef.current === identity) return;
      bootedRef.current = identity;
      if (isPreview) {
        setPreview(true);
        setSession(null);
        loadLocal("preview");
        setStatus("ready");
        return;
      }
      setPreview(false);
      setSession(s);
      if (s?.user) {
        await loadRemote(s.user.id, s.user.email ?? undefined);
        setStatus("ready");
      } else {
        setProfile(null);
        setStatus("anon");
      }
    },
    [loadLocal, loadRemote]
  );

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) bootstrap(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      if (mounted) bootstrap(s);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [bootstrap]);

  const refresh = useCallback(async () => {
    if (preview) loadLocal("preview");
    else if (session?.user) await loadRemote(session.user.id, session.user.email ?? undefined);
  }, [preview, session, loadLocal, loadRemote]);

  /* -------------------------------- actions -------------------------------- */

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") window.localStorage.removeItem(PREVIEW_KEY);
    setPreviewCookie(false);
    await supabase.auth.signOut();
    setPreview(false);
    setSession(null);
    setProfile(null);
    setStatus("anon");
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: { access_type: "offline", prompt: "consent" } },
    });
    if (error) toast(`${error.message} — enable Google in Supabase Auth → Providers.`, "error");
  }, [toast]);

  const enterPreview = useCallback(() => {
    window.localStorage.setItem(PREVIEW_KEY, "1");
    setPreviewCookie(true);
    setPreview(true);
    setSession(null);
    loadLocal("preview");
    setStatus("ready");
  }, [loadLocal]);

  const exitPreview = useCallback(() => {
    window.localStorage.removeItem(PREVIEW_KEY);
    setPreviewCookie(false);
    setPreview(false);
    setProfile(null);
    setStatus("anon");
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!profile) return;
      const next = { ...profile, ...patch };
      setProfile(next);
      if (preview || !userId) {
        writeLocal("preview", "profile", next);
        return;
      }
      const { error } = await supabase.from("student_profiles").update(patch).eq("id", userId);
      if (error) toast(error.message, "error");
      else toast("Profile updated");
    },
    [profile, preview, userId, toast]
  );

  const toggleLessonComplete = useCallback(
    async (chapterKey: string) => {
      if (!userId) return;
      const current = lessonState[chapterKey] ?? { chapter_key: chapterKey, completed: false, bookmarked: false };
      const next = { ...current, completed: !current.completed };
      const map = { ...lessonState, [chapterKey]: next };
      setLessonState(map);
      if (preview) {
        writeLocal(userId, "lesson_state", Object.values(map));
      } else {
        const { error } = await supabase.from("lesson_state").upsert(
          {
            user_id: userId,
            chapter_key: chapterKey,
            completed: next.completed,
            bookmarked: next.bookmarked,
            last_opened_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,chapter_key" }
        );
        if (error) toast(error.message, "error");
      }
      if (next.completed) toast("Chapter marked complete — mastery updated");
    },
    [userId, lessonState, preview, toast]
  );

  const toggleBookmark = useCallback(
    async (chapterKey: string) => {
      if (!userId) return;
      const current = lessonState[chapterKey] ?? { chapter_key: chapterKey, completed: false, bookmarked: false };
      const next = { ...current, bookmarked: !current.bookmarked };
      const map = { ...lessonState, [chapterKey]: next };
      setLessonState(map);
      if (preview) writeLocal(userId, "lesson_state", Object.values(map));
      else
        await supabase.from("lesson_state").upsert(
          { user_id: userId, chapter_key: chapterKey, completed: next.completed, bookmarked: next.bookmarked, updated_at: new Date().toISOString() },
          { onConflict: "user_id,chapter_key" }
        );
      toast(next.bookmarked ? "Saved to revision list" : "Removed from revision list", "info");
    },
    [userId, lessonState, preview, toast]
  );

  const markOpened = useCallback(
    (chapterKey: string) => {
      if (!userId) return;
      if (preview) {
        const current = lessonState[chapterKey];
        if (!current) {
          const map = { ...lessonState, [chapterKey]: { chapter_key: chapterKey, completed: false, bookmarked: false } };
          setLessonState(map);
          writeLocal(userId, "lesson_state", Object.values(map));
        }
        return;
      }
      if (lessonState[chapterKey]) return;
      supabase
        .from("lesson_state")
        .upsert(
          { user_id: userId, chapter_key: chapterKey, last_opened_at: new Date().toISOString() },
          { onConflict: "user_id,chapter_key", ignoreDuplicates: true }
        )
        .then(() => undefined);
    },
    [userId, preview, lessonState]
  );

  const saveNote = useCallback(
    (chapterKey: string, body: string) => {
      if (!userId) return;
      const map = { ...notes, [chapterKey]: body };
      setNotes(map);
      if (preview) {
        writeLocal(userId, "notes", map);
        return;
      }
      supabase
        .from("notes")
        .upsert(
          { user_id: userId, chapter_key: chapterKey, subject_code: chapterKey.split("-")[0].toUpperCase(), body, updated_at: new Date().toISOString() },
          { onConflict: "user_id,chapter_key" }
        )
        .then(({ error }) => {
          if (error) toast("Note not saved: " + error.message, "error");
        });
    },
    [userId, notes, preview, toast]
  );

  const recordAttempt = useCallback(
    async (q: Question, isCorrect: boolean, marks: number, seconds: number, answer?: string) => {
      if (!userId) return;
      const row: Attempt = {
        id: uid(),
        question_key: q.id,
        subject_code: q.subject,
        chapter_key: q.chapterId,
        is_correct: isCorrect,
        marks_awarded: marks,
        max_marks: q.marks,
        time_spent_seconds: seconds,
        created_at: new Date().toISOString(),
      };
      setAttempts((prev) => [row, ...prev]);
      if (preview) {
        writeLocal(userId, "attempts", [row, ...attempts]);
      } else {
        await supabase.from("question_attempts").insert({
          user_id: userId,
          question_key: q.id,
          subject_code: q.subject,
          chapter_key: q.chapterId,
          is_correct: isCorrect,
          marks_awarded: marks,
          max_marks: q.marks,
          time_spent_seconds: seconds,
          answer_text: answer ?? null,
          source: q.source,
        });
      }
    },
    [userId, preview, attempts]
  );

  const reviewFlashcard = useCallback(
    async (cardKey: string, rating: Rating) => {
      if (!userId) return;
      const def = ALL_CARDS.find((c) => c.id === cardKey);
      if (!def) return;
      const existing = cards[cardKey];
      const sched = review(existing, rating);
      const next: StoredCard = {
        card_key: cardKey,
        subject_code: def.subject,
        chapter_key: def.chapterId,
        front: def.front,
        back: def.back,
        ...sched,
      };
      const map = { ...cards, [cardKey]: next };
      setCards(map);
      if (preview) {
        writeLocal(userId, "cards", Object.values(map));
        return;
      }
      await supabase.from("flashcards").upsert(
        {
          user_id: userId,
          card_key: cardKey,
          subject_code: def.subject,
          chapter_key: def.chapterId,
          front: def.front,
          back: def.back,
          ease: sched.ease,
          interval_days: sched.intervalDays,
          reps: sched.reps,
          lapses: sched.lapses,
          due_at: sched.dueAt,
          last_reviewed_at: sched.lastReviewedAt,
        },
        { onConflict: "user_id,card_key" }
      );
    },
    [userId, cards, preview]
  );

  const logStudySession = useCallback(
    async (minutes: number, subjectCode?: string | null, chapterKey?: string | null) => {
      if (!userId) return;
      const row: StudySession = {
        id: uid(),
        duration_minutes: Math.max(1, Math.round(minutes)),
        subject_code: subjectCode ?? null,
        chapter_key: chapterKey ?? null,
        created_at: new Date().toISOString(),
      };
      setSessions((prev) => [row, ...prev]);
      if (preview) {
        writeLocal(userId, "sessions", [row, ...sessions]);
        return;
      }
      await supabase.from("study_sessions").insert({
        user_id: userId,
        duration_minutes: row.duration_minutes,
        subject_code: row.subject_code,
        chapter_key: row.chapter_key,
      });
    },
    [userId, preview, sessions]
  );

  const addTask = useCallback(
    async (task: { title: string; subject_code: string; chapter_key?: string | null; planned_minutes: number; scheduled_date: string; task_type?: string }) => {
      if (!userId) return;
      const row: StudyTask = {
        id: uid(),
        title: task.title,
        subject_code: task.subject_code,
        chapter_key: task.chapter_key ?? null,
        planned_minutes: task.planned_minutes,
        scheduled_date: task.scheduled_date,
        task_type: task.task_type ?? "custom",
        status: "pending",
      };
      setTasks((prev) => [...prev, row]);
      if (preview) {
        writeLocal(userId, "tasks", [...tasks, row]);
      } else {
        const { data } = await supabase
          .from("study_tasks")
          .insert({
            user_id: userId,
            title: row.title,
            subject_code: row.subject_code,
            chapter_key: row.chapter_key,
            planned_minutes: row.planned_minutes,
            scheduled_date: row.scheduled_date,
            task_type: row.task_type,
            status: "pending",
          })
          .select()
          .single();
        if (data) setTasks((prev) => prev.map((t) => (t.id === row.id ? (data as StudyTask) : t)));
      }
      toast("Task added to your plan");
    },
    [userId, preview, tasks, toast]
  );

  const completeTask = useCallback(
    async (task: StudyTask) => {
      if (!userId) return;
      const updated = { ...task, status: "completed", actual_minutes: task.planned_minutes, completed_at: new Date().toISOString() };
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      if (preview) {
        writeLocal(userId, "tasks", tasks.map((t) => (t.id === task.id ? updated : t)));
      } else {
        await supabase
          .from("study_tasks")
          .update({ status: "completed", actual_minutes: task.planned_minutes, completed_at: updated.completed_at })
          .eq("id", task.id);
      }
      await logStudySession(task.planned_minutes, task.subject_code === "ALL" ? null : task.subject_code, task.chapter_key);
      toast("Task complete — session logged");
    },
    [userId, preview, tasks, logStudySession, toast]
  );

  const toggleTask = useCallback(
    async (task: StudyTask) => {
      if (task.status === "completed") {
        const updated = { ...task, status: "pending" as const, actual_minutes: 0, completed_at: null };
        setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
        if (preview) writeLocal(userId!, "tasks", tasks.map((t) => (t.id === task.id ? updated : t)));
        else await supabase.from("study_tasks").update({ status: "pending", completed_at: null }).eq("id", task.id);
      } else {
        await completeTask(task);
      }
    },
    [completeTask, preview, tasks, userId]
  );

  const deleteTask = useCallback(
    async (task: StudyTask) => {
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      if (userId && preview) writeLocal(userId, "tasks", tasks.filter((t) => t.id !== task.id));
      else if (userId) await supabase.from("study_tasks").delete().eq("id", task.id);
      toast("Task removed", "info");
    },
    [userId, preview, tasks, toast]
  );

  const generatePlan = useCallback(async () => {
    if (!userId) return;
    const statsNow = chapterStats(attempts, Object.values(lessonState), Object.values(cards));
    const plan: PlannedTask[] = buildWeeklyPlan({
      dailyMinutes: profile?.daily_study_minutes ?? 180,
      subjectCodes: profile?.selected_subject_codes ?? DEFAULT_SUBJECTS,
      stats: statsNow,
    });

    const rows = plan.map((p) => ({
      user_id: userId,
      subject_code: p.subject_code,
      chapter_key: p.chapter_key,
      task_type: p.task_type,
      title: p.title,
      scheduled_date: p.scheduled_date,
      planned_minutes: p.planned_minutes,
      status: "pending",
    }));

    if (preview) {
      const local: StudyTask[] = rows.map((r, i) => ({ ...r, id: `p-${Date.now()}-${i}` }));
      const kept = tasks.filter((t) => t.status === "completed");
      setTasks([...kept, ...local]);
      writeLocal(userId, "tasks", [...kept, ...local]);
      toast("7-day adaptive plan generated");
      return;
    }

    await supabase.from("study_tasks").delete().eq("user_id", userId).eq("status", "pending").gte("scheduled_date", todayKey());
    const { data, error } = await supabase.from("study_tasks").insert(rows).select();
    if (error) {
      toast(error.message, "error");
      return;
    }
    setTasks((prev) => [...prev.filter((t) => !(t.status === "pending" && t.scheduled_date >= todayKey())), ...((data ?? []) as StudyTask[])]);
    toast("7-day adaptive plan generated");
  }, [userId, attempts, lessonState, cards, profile, preview, tasks, toast]);

  const syncRoadmap = useCallback(
    async (plan: RoadmapTaskInput[]) => {
      if (!userId) return { written: 0 };
      const from = todayKey();
      const rows = plan
        .filter((p) => p.scheduled_date >= from)
        .map((p) => ({ ...p, user_id: userId, status: "pending" as const }));

      if (preview) {
        const kept = tasks.filter((t) => t.status === "completed" || t.scheduled_date < from);
        const local: StudyTask[] = rows.map((r, i) => ({ ...r, id: `rm-${Date.now()}-${i}` }));
        const next = [...kept, ...local].sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
        setTasks(next);
        writeLocal(userId, "tasks", next);
        return { written: local.length };
      }

      const removed = tasks
        .filter((t) => t.status !== "completed" && t.scheduled_date >= from)
        .map(({ id: _id, ...rest }) => rest);

      await supabase.from("study_tasks").delete().eq("user_id", userId).eq("status", "pending").gte("scheduled_date", from);
      for (let i = 0; i < rows.length; i += 100) {
        const { error } = await supabase.from("study_tasks").insert(rows.slice(i, i + 100));
        if (error) {
          // Never leave the student with an empty week: restore what was there.
          for (let j = 0; j < removed.length; j += 100) {
            await supabase.from("study_tasks").insert(removed.slice(j, j + 100));
          }
          const { data } = await supabase.from("study_tasks").select("*").eq("user_id", userId).order("scheduled_date").limit(800);
          setTasks((data ?? []) as StudyTask[]);
          toast("Could not save the new plan — your previous plan was restored", "error");
          return { written: 0 };
        }
      }
      const { data } = await supabase.from("study_tasks").select("*").eq("user_id", userId).order("scheduled_date");
      setTasks((data ?? []) as StudyTask[]);
      return { written: rows.length };
    },
    [userId, preview, tasks, toast]
  );

  const saveExam = useCallback(
    async ({ title, answers, results, score, max, seconds, startedAt }: { title: string; answers: Record<string, string>; results: any; score: number; max: number; seconds: number; startedAt: string }) => {
      if (!userId) return;
      const row: ExamAttempt = {
        id: uid(),
        title,
        total_score: score,
        max_score: max,
        percentage: max ? Math.round((score / max) * 100) : 0,
        status: "submitted",
        started_at: startedAt,
        submitted_at: new Date().toISOString(),
        results,
        answers,
        duration_seconds: seconds,
      };
      setExams((prev) => [row, ...prev]);
      if (preview) {
        writeLocal(userId, "exams", [row, ...exams]);
        return;
      }
      await supabase.from("exam_attempts").insert({
        user_id: userId,
        title,
        paper_snapshot: results?.paper ?? null,
        answers,
        results,
        total_score: score,
        max_score: max,
        percentage: row.percentage,
        status: "submitted",
        started_at: startedAt,
        submitted_at: row.submitted_at,
        duration_seconds: seconds,
      });
    },
    [userId, preview, exams]
  );

  /* ------------------------------- derived data ------------------------------- */

  const stats = useMemo(() => chapterStats(attempts, Object.values(lessonState), Object.values(cards)), [attempts, lessonState, cards]);
  const subjectCodes = profile?.selected_subject_codes ?? DEFAULT_SUBJECTS;
  const readinessData = useMemo(() => readiness(stats, subjectCodes), [stats, subjectCodes]);
  const streak = useMemo(() => streakDays(sessions, attempts), [sessions, attempts]);
  const minutesToday = useMemo(
    () => sessions.filter((s) => s.created_at.slice(0, 10) === todayKey()).reduce((sum, s) => sum + s.duration_minutes, 0),
    [sessions]
  );
  const dueCards = useMemo(() => dueCardList(cards) as StoredCard[], [cards]);
  const weekly = useMemo(() => weeklyMinutes(sessions, 14), [sessions]);
  const subjectTime = useMemo(() => timeBySubject(sessions), [sessions]);
  const trend = useMemo(() => accuracyTrend(attempts, 14), [attempts]);

  const value: Ctx = {
    status,
    preview,
    session,
    user: preview ? { id: "preview", email: "preview@arthaclass.app" } : session?.user ? { id: session.user.id, email: session.user.email } : null,
    profile,
    subjects: subjectCodes,
    lessonState,
    notes,
    cards,
    attempts,
    sessions,
    tasks,
    exams,
    stats,
    readinessScore: readinessData.overall,
    perSubject: readinessData.per,
    streak,
    minutesToday,
    dueCards,
    weekly,
    subjectTime,
    trend,
    toasts,
    signOut,
    signInWithGoogle,
    enterPreview,
    exitPreview,
    updateProfile,
    toggleLessonComplete,
    toggleBookmark,
    markOpened,
    saveNote,
    recordAttempt,
    reviewFlashcard,
    logStudySession,
    addTask,
    completeTask,
    toggleTask,
    deleteTask,
    generatePlan,
    syncRoadmap,
    saveExam,
    toast,
    refresh,
    loadError,
    dismissLoadError: () => setLoadError(null),
  };

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudent must be used inside <StudentProvider>");
  return ctx;
}

export const CHAPTER_INDEX = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
