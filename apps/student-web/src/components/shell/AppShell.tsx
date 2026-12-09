"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Brain,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  Flame,
  Gauge,
  LayoutDashboard,
  LibraryBig,
  LineChart,
  LogOut,
  Map as MapIcon,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useStudent } from "@/lib/store";
import { CHAPTERS } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { RESOURCES } from "@/content/resources";
import { QUESTIONS } from "@/content/questions";
import { cn, formatClock, formatMinutes } from "@/lib/utils";
import { Avatar } from "@/components/ui";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  blurb: string;
}

/**
 * Ten destinations is what the product has; ten buttons in a header is what breaks it.
 * They are grouped into three intents a student actually holds in their head, and the
 * group is what the header shows.
 */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Study",
    items: [
      { href: "/dashboard", label: "Home", icon: LayoutDashboard, blurb: "Today, at a glance" },
      { href: "/roadmap", label: "Roadmap", icon: MapIcon, blurb: "The plan, day by day" },
      { href: "/learn", label: "Learn", icon: BookOpen, blurb: "Chapters, lessons, notes" },
      { href: "/planner", label: "Planner", icon: CalendarDays, blurb: "Blocks and calendar" },
    ],
  },
  {
    label: "Practice",
    items: [
      { href: "/practice", label: "Practice", icon: Brain, blurb: "Questions and flashcards" },
      { href: "/tests", label: "Mock tests", icon: ClipboardList, blurb: "Timed papers, real marking" },
      { href: "/diagnostic", label: "Readiness check", icon: Gauge, blurb: "Where you actually stand" },
    ],
  },
  {
    label: "Insight",
    items: [
      { href: "/analytics", label: "Analytics", icon: LineChart, blurb: "Accuracy, gaps, trends" },
      { href: "/tutor", label: "AI tutor", icon: Sparkles, blurb: "Ask about any chapter" },
      { href: "/resources", label: "Library", icon: LibraryBig, blurb: "Papers, notes, syllabus" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

const MOBILE_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/roadmap", label: "Roadmap", icon: MapIcon },
  { href: "/practice", label: "Practice", icon: Brain },
  { href: "/tutor", label: "Tutor", icon: Sparkles },
];

function NavMenus() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const activeGroup = NAV_GROUPS.find((group) => group.items.some((item) => pathname.startsWith(item.href)))?.label;

  return (
    <div ref={ref} className="ml-3 hidden items-center gap-0.5 lg:flex">
      {NAV_GROUPS.map((group) => {
        const isOpen = open === group.label;
        const isActive = activeGroup === group.label;
        return (
          <div key={group.label} className="relative">
            <button
              onClick={() => setOpen(isOpen ? null : group.label)}
              aria-expanded={isOpen}
              aria-controls={isOpen ? `menu-${group.label}` : undefined}
              className={cn(
                "flex min-h-10 items-center gap-1 rounded-lg px-3 py-2 text-[12.5px] font-semibold transition",
                isActive || isOpen ? "bg-surface text-brand shadow-sm ring-1 ring-line" : "text-ink-soft hover:bg-surface/70 hover:text-ink"
              )}
            >
              {group.label}
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
            </button>

            {isOpen && (
              <div
                id={`menu-${group.label}`}
                aria-label={group.label}
                className="absolute left-0 top-11 z-50 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-float"
              >
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition",
                        active ? "bg-brand-soft/70" : "hover:bg-paper-deep/60"
                      )}
                    >
                      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-brand" : "text-muted")} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className={cn("block text-[12.5px] font-semibold", active ? "text-brand" : "text-ink")}>{item.label}</span>
                        <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{item.blurb}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="group flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-paper shadow-sm">
        <span className="font-display text-lg font-semibold leading-none">A</span>
        <span className="absolute bottom-1 left-1.5 right-1.5 h-[2px] rounded-full bg-ochre/80" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[17px] font-semibold tracking-tight text-ink">ArthaClass</span>
        <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em] text-muted">CBSE XII · 2026–27</span>
      </span>
    </Link>
  );
}

function FocusTimer() {
  const { logStudySession, toast, profile } = useStudent();
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState("ACC");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running) {
      setRunning(false);
      logStudySession(preset, subject, null);
      toast(`Focus session logged — ${preset} min of ${SUBJECT_BY_CODE[subject as keyof typeof SUBJECT_BY_CODE]?.short ?? "study"}`);
      setLeft(preset * 60);
    }
  }, [left, running, preset, subject, logStudySession, toast]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const changePreset = (mins: number) => {
    setPreset(mins);
    setLeft(mins * 60);
    setRunning(false);
  };

  const saveElapsed = async () => {
    const elapsed = preset * 60 - left;
    if (elapsed < 60) {
      toast("Run the timer for at least a minute before logging", "info");
      return;
    }
    await logStudySession(elapsed / 60, subject, null);
    toast(`Logged ${Math.round(elapsed / 60)} minutes`);
    setRunning(false);
    setLeft(preset * 60);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex min-h-10 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition",
          running ? "border-brand/30 bg-brand-soft text-brand" : "border-line bg-surface text-ink-soft hover:border-ink/20"
        )}
      >
        <span className="sr-only">Focus timer</span>
        <Clock className={cn("h-3.5 w-3.5", running && "animate-pulse")} aria-hidden="true" />
        <span className="font-mono">{formatClock(left)}</span>
        {running ? <Pause className="h-3 w-3" aria-hidden="true" /> : <Play className="h-3 w-3" aria-hidden="true" />}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-line bg-surface p-4 shadow-float">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Focus sprint</p>
            <span className="text-[10px] text-muted">Goal {formatMinutes(profile?.daily_study_minutes ?? 180)}/day</span>
          </div>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-ink">{formatClock(left)}</p>
          <div className="mt-3 flex gap-1.5">
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                onClick={() => changePreset(m)}
                className={cn(
                  "flex-1 rounded-lg border py-1 text-[11px] font-semibold transition",
                  preset === m ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:text-ink"
                )}
              >
                {m}m
              </button>
            ))}
          </div>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="input mt-3 !py-1.5 text-xs">
            {SUBJECTS.filter((s) => profile?.selected_subject_codes?.includes(s.code) ?? true).map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => setRunning((r) => !r)} className="btn-primary flex-1 !py-2 text-xs">
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? "Pause" : "Start"}
            </button>
            <button
              onClick={() => changePreset(preset)}
              className="btn-secondary !px-2.5 !py-2"
              aria-label={`Reset timer to ${preset}`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <button onClick={saveElapsed} className="mt-2 w-full rounded-lg border border-line py-1.5 text-[11px] font-semibold text-ink-soft hover:bg-paper">
            Log elapsed time
          </button>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { profile, user, signOut, preview, exitPreview } = useStudent();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-10 min-w-10 items-center justify-center rounded-full p-0.5 hover:bg-paper-deep"
        aria-expanded={open}
      >
        <span className="sr-only">Account menu</span>
        <Avatar name={profile?.full_name ?? "Student"} size={30} />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-60 overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
          <div className="border-b border-line-soft px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink">{profile?.full_name ?? "Student"}</p>
            <p className="truncate text-[11px] text-muted">{preview ? "Preview workspace · local only" : user?.email}</p>
          </div>
          <Link href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-ink-soft hover:bg-paper">
            <Settings className="h-3.5 w-3.5" /> Settings & subjects
          </Link>
          <Link href="/resources" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-ink-soft hover:bg-paper">
            <LibraryBig className="h-3.5 w-3.5" /> Official resources
          </Link>
          <button
            onClick={() => {
              setOpen(false);
              if (preview) exitPreview();
              else signOut();
              window.location.href = "/";
            }}
            className="flex w-full items-center gap-2 border-t border-line-soft px-4 py-2.5 text-left text-xs font-medium text-rose hover:bg-rose-soft/50"
          >
            <LogOut className="h-3.5 w-3.5" /> {preview ? "Exit preview" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

type PaletteItem = { id: string; title: string; sub: string; href: string; group: string };

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo<PaletteItem[]>(() => {
    const pages: PaletteItem[] = [
      ...NAV_ITEMS.map((n) => ({ id: `p-${n.href}`, title: n.label, sub: "Go to page", href: n.href, group: "Pages" })),
      { id: "p-settings", title: "Settings", sub: "Profile, subjects, exam date", href: "/settings", group: "Pages" },
    ];
    const chapters: PaletteItem[] = CHAPTERS.map((c) => ({
      id: `c-${c.id}`,
      title: c.title,
      sub: `${SUBJECT_BY_CODE[c.subject].name} · Chapter ${c.no}`,
      href: `/learn/${c.subject.toLowerCase()}/${c.id}`,
      group: "Chapters",
    }));
    const resources: PaletteItem[] = RESOURCES.slice(0, 20).map((r) => ({
      id: `r-${r.id}`,
      title: r.title,
      sub: `${r.org} · ${r.type}`,
      href: "/resources",
      group: "Resources",
    }));
    const questions: PaletteItem[] = QUESTIONS.slice(0, 40).map((qq) => ({
      id: `q-${qq.id}`,
      title: qq.prompt.slice(0, 80),
      sub: `${SUBJECT_BY_CODE[qq.subject].short} · ${qq.marks} mark`,
      href: `/practice?chapter=${qq.chapterId}`,
      group: "Questions",
    }));
    return [...pages, ...chapters, ...resources, ...questions];
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return index.filter((i) => i.group === "Pages").slice(0, 6);
    return index
      .filter((i) => `${i.title} ${i.sub}`.toLowerCase().includes(term))
      .slice(0, 12);
  }, [q, index]);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => Math.min(results.length - 1, a + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
      }
      if (e.key === "Enter" && results[active]) {
        router.push(results[active].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, active, onClose, router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink/30 px-4 pt-[12vh] backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search ArthaClass"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line-soft px-4 py-3">
          <Search className="h-4 w-4 text-muted" />
          <input
            ref={inputRef}
            type="search"
            aria-label="Search the app"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            placeholder="Search chapters, questions, resources…"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">esc</kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-1.5">
          {results.length === 0 && <p className="px-4 py-6 text-center text-xs text-muted">No matches. Try “partnership”, “elasticity” or “SQP”.</p>}
          {results.map((r, i) => (
            <button
              key={r.id}
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                router.push(r.href);
                onClose();
              }}
              className={cn("flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left", i === active ? "bg-brand-soft/70" : "hover:bg-paper")}
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink">{r.title}</span>
                <span className="block truncate text-[11px] text-muted">{r.sub}</span>
              </span>
              <span className="shrink-0 rounded-full bg-paper-deep px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-muted">{r.group}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-line-soft px-4 py-2 text-[10px] text-muted">
          <span>↑↓ to navigate · ↵ to open</span>
          <span>ArthaClass search</span>
        </div>
      </div>
    </div>
  );
}

function MobileNav({ onMore }: { onMore: () => void }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      {MOBILE_ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-11 flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold transition", active ? "text-brand" : "text-muted")}
          >
            <Icon className={cn("h-[18px] w-[18px]", active && "stroke-[2.3]")} />
            {item.label}
          </Link>
        );
      })}
      <button onClick={onMore} className="flex min-h-11 flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold text-muted">
        <Menu className="h-[18px] w-[18px]" />
        More
      </button>
    </nav>
  );
}

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-ink/40 backdrop-blur-sm md:hidden" onClick={onClose}>
      <div className="w-full rounded-t-3xl border border-line bg-surface p-4 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-lg font-semibold text-ink">All sections</p>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-paper-deep">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{group.label}</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-2 rounded-xl border px-2.5 py-2 text-[11.5px] font-semibold",
                        active ? "border-brand/35 bg-brand-soft/60 text-brand" : "border-line bg-paper/60 text-ink-soft"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          <Link
            href="/settings"
            onClick={onClose}
            className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-paper/60 px-2.5 py-2 text-[11.5px] font-semibold text-ink-soft"
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" /> Settings
          </Link>
        </div>
      </div>
    </div>
  );
}

function Toasts() {
  const { toasts } = useStudent();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-20 left-1/2 z-[95] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "animate-fade-up w-full rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-float backdrop-blur",
            t.kind === "error"
              ? "border-rose/25 bg-rose-soft/95 text-rose"
              : t.kind === "info"
              ? "border-line bg-surface/95 text-ink-soft"
              : "border-brand/20 bg-brand text-paper"
          )}
        >
          {t.title}
        </div>
      ))}
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, streak, minutesToday, preview, exitPreview, loadError, dismissLoadError } = useStudent();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-3 sm:px-6">
          <Brand />

          <NavMenus />

          <div className="ml-auto flex items-center gap-1.5">
            <span className="hidden items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft sm:flex">
              <Flame className={cn("h-3.5 w-3.5", streak > 0 ? "text-ochre" : "text-muted")} />
              {streak}d
            </span>
            <span className="hidden items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft md:flex">
              <Target className="h-3.5 w-3.5 text-brand" />
              {formatMinutes(minutesToday)}
            </span>
            <FocusTimer />
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-muted hover:text-ink sm:flex"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Search</span>
              <kbd className="hidden text-[10px] lg:inline">⌘K</kbd>
            </button>
            <UserMenu />
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-center gap-2 border-t border-rose/20 bg-rose-soft px-3 py-1.5 text-[11px] font-medium text-rose"
          >
            <span className="font-semibold">Sync problem</span> — {loadError}
            <button onClick={dismissLoadError} className="underline underline-offset-2 hover:text-ink">
              Dismiss
            </button>
          </div>
        )}

        {preview && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-ochre/20 bg-ochre-soft px-3 py-1.5 text-[11px] font-medium text-ochre">
            <span className="font-semibold">Preview mode</span> — sample workspace saved to this browser only.
            <button onClick={exitPreview} className="inline-flex min-h-6 items-center underline underline-offset-2 hover:text-ink">
              Sign in to sync
            </button>
          </div>
        )}
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-[1440px] px-3 pb-24 pt-5 outline-none sm:px-6 md:pb-12">
        {children}
      </main>

      <MobileNav onMore={() => setMoreOpen(true)} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toasts />

      <footer className="hidden border-t border-line/70 px-6 py-5 text-[11px] text-muted md:block">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span>
            ArthaClass · {profile?.full_name ?? "Student"} · Target {profile?.target_score ?? 95}% · Board {profile?.exam_date ?? "2027-02-16"}
          </span>
          <span>Curriculum aligned to official CBSE 2026–27 documents. Always verify weightages against the linked syllabus.</span>
        </div>
      </footer>
    </div>
  );
}
