"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, Clock, Plus, RefreshCw, Sparkles, Timer, Trash2, TrendingUp } from "lucide-react";
import { useStudent } from "@/lib/store";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { CHAPTERS } from "@/content/chapters";
import { Donut, Heatmap } from "@/components/charts";
import { Badge, Card, Modal, Progress, SectionHeader } from "@/components/ui";
import { addDays, cn, formatMinutes, lastNDaysSafe, shortDate, todayKey, weekday } from "@/lib/utils";

export default function PlannerPage() {
  const {
    tasks,
    toggleTask,
    deleteTask,
    generatePlan,
    addTask,
    sessions,
    profile,
    weekly,
    subjectTime,
    stats,
  } = useStudent();

  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "ACC", chapter: "", minutes: 45, date: todayKey() });

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => todayKey(addDays(new Date(), i))), []);
  const dayTasks = tasks.filter((t) => t.scheduled_date === selectedDate);
  const done = dayTasks.filter((t) => t.status === "completed");
  const plannedMinutes = dayTasks.reduce((s, t) => s + t.planned_minutes, 0);
  const target = profile?.daily_study_minutes ?? 180;

  const heatDays = useMemo(() => {
    const keys = lastNDaysSafe(42);
    const map = new Map(keys.map((k) => [k, 0]));
    sessions.forEach((s) => {
      const k = s.created_at.slice(0, 10);
      if (map.has(k)) map.set(k, (map.get(k) ?? 0) + s.duration_minutes);
    });
    return keys.map((k) => ({ date: k, minutes: map.get(k) ?? 0 }));
  }, [sessions]);

  const weekTotal = weekly.reduce((s, d) => s + d.minutes, 0);
  const weekPlanned = tasks.filter((t) => days.includes(t.scheduled_date)).reduce((s, t) => s + t.planned_minutes, 0);

  const submitTask = async () => {
    if (!form.title.trim()) return;
    await addTask({
      title: form.title.trim(),
      subject_code: form.subject,
      chapter_key: form.chapter || null,
      planned_minutes: Number(form.minutes) || 30,
      scheduled_date: form.date,
      task_type: "custom",
    });
    setOpen(false);
    setForm({ title: "", subject: "ACC", chapter: "", minutes: 45, date: selectedDate });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Study planner</p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">A plan that survives a bad day.</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Adaptive blocks by mark weightage, weakness and days left — regenerate any time without losing completed work.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setOpen(true)} className="btn-secondary !py-2 text-xs"><Plus className="h-3.5 w-3.5" /> Add task</button>
          <button onClick={generatePlan} className="btn-primary !py-2 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Regenerate week</button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-7">
        {days.map((d) => {
          const list = tasks.filter((t) => t.scheduled_date === d);
          const complete = list.filter((t) => t.status === "completed").length;
          const active = d === selectedDate;
          return (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              className={cn(
                "rounded-xl border p-2.5 text-left transition",
                active ? "border-brand bg-brand text-paper shadow-sm" : "border-line bg-surface hover:border-brand/30"
              )}
            >
              <p className={cn("text-[10px] font-semibold uppercase tracking-wider", active ? "text-paper/70" : "text-muted")}>
                {d === todayKey() ? "Today" : weekday(d)}
              </p>
              <p className={cn("font-display text-lg font-semibold leading-tight", active ? "text-paper" : "text-ink")}>{shortDate(d)}</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className={cn("h-1.5 flex-1 overflow-hidden rounded-full", active ? "bg-white/20" : "bg-paper-deep")}>
                  <span className={cn("block h-full rounded-full", active ? "bg-paper" : "bg-brand")} style={{ width: `${list.length ? (complete / list.length) * 100 : 0}%` }} />
                </span>
                <span className={cn("text-[10px] font-semibold", active ? "text-paper/80" : "text-muted")}>{complete}/{list.length}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="eyebrow">{selectedDate === todayKey() ? "Today" : weekday(selectedDate)}</p>
              <h2 className="mt-0.5 font-display text-xl font-semibold text-ink">{shortDate(selectedDate)} · {dayTasks.length} blocks</h2>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-muted">Planned</p>
              <p className="text-[13px] font-semibold text-ink">{formatMinutes(plannedMinutes)} <span className="font-normal text-muted">/ {formatMinutes(target)}</span></p>
            </div>
          </div>
          <Progress value={dayTasks.length ? (done.length / dayTasks.length) * 100 : 0} className="mt-3" />

          <div className="mt-4 space-y-2">
            {dayTasks.length === 0 && (
              <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
                <CalendarDays className="mx-auto h-5 w-5 text-muted" />
                <p className="mt-2 text-[12.5px] font-semibold text-ink">Nothing scheduled</p>
                <p className="mt-0.5 text-[11px] text-muted">Generate the week or add your own block.</p>
                <div className="mt-3 flex justify-center gap-2">
                  <button onClick={() => setOpen(true)} className="btn-secondary !py-1.5 text-[11px]"><Plus className="h-3 w-3" /> Add task</button>
                  <button onClick={generatePlan} className="btn-primary !py-1.5 text-[11px]"><Sparkles className="h-3 w-3" /> Auto-plan</button>
                </div>
              </div>
            )}
            {dayTasks
              .slice()
              .sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed"))
              .map((t) => {
                const sub = SUBJECT_BY_CODE[t.subject_code as string];
                const ch = t.chapter_key ? CHAPTERS.find((c) => c.id === t.chapter_key) : null;
                const complete = t.status === "completed";
                return (
                  <div key={t.id} className={cn("group flex items-center gap-3 rounded-xl border px-3 py-2.5", complete ? "border-line/60 bg-paper/50" : "border-line bg-surface")}>
                    <button
                      onClick={() => toggleTask(t)}
                      className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", complete ? "border-brand bg-brand text-paper" : "border-line hover:border-brand")}
                      aria-label="Toggle task"
                    >
                      {complete && <Check className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-[12.5px] font-semibold", complete ? "text-muted line-through" : "text-ink")}>{t.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted">
                        <span className={cn("rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider", "bg-paper-deep text-ink-soft")}>{t.task_type}</span>
                        {sub?.short ?? "All"} {ch ? `· Ch ${ch.no}` : ""} · {t.planned_minutes} min
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {t.chapter_key && (
                        <Link href={`/learn/${t.subject_code.toLowerCase()}/${t.chapter_key}`} className="hidden rounded-lg border border-line px-2 py-1 text-[10px] font-semibold text-ink-soft hover:border-brand hover:text-brand sm:block">
                          Open
                        </Link>
                      )}
                      <button onClick={() => deleteTask(t)} className="rounded-lg p-1.5 text-muted opacity-0 transition hover:bg-rose-soft hover:text-rose group-hover:opacity-100" aria-label="Delete task">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>

        <aside className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="eyebrow">This week</p>
              <Badge tone="brand"><TrendingUp className="h-3 w-3" /> {formatMinutes(weekTotal)}</Badge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-paper px-2.5 py-2">
                <p className="text-[10px] text-muted">Logged</p>
                <p className="font-display text-lg font-semibold text-ink">{formatMinutes(weekTotal)}</p>
              </div>
              <div className="rounded-lg bg-paper px-2.5 py-2">
                <p className="text-[10px] text-muted">Planned</p>
                <p className="font-display text-lg font-semibold text-ink">{formatMinutes(weekPlanned)}</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Last 6 weeks</p>
              <Heatmap days={heatDays} />
            </div>
          </Card>

          <Card className="p-4">
            <p className="eyebrow">Time by subject</p>
            <div className="mt-3 flex items-center gap-3">
              <Donut
                size={96}
                thickness={13}
                segments={subjectTime.length ? subjectTime.slice(0, 6).map((s) => ({ label: s.code, value: s.minutes })) : [{ label: "none", value: 1 }]}
                center={<span className="font-display text-sm font-semibold">{formatMinutes(weekTotal)}</span>}
                centerSub="logged"
              />
              <div className="min-w-0 flex-1 space-y-1">
                {subjectTime.slice(0, 5).map((s, i) => (
                  <div key={s.code} className="flex items-center justify-between gap-1 text-[10.5px]">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: ["#0b5d46", "#a9681f", "#6b3f6e", "#2b5d8a", "#a8412f"][i % 5] }} />
                      <span className="truncate text-muted">{SUBJECT_BY_CODE[s.code]?.short ?? "Other"}</span>
                    </span>
                    <span className="font-semibold text-ink">{formatMinutes(s.minutes)}</span>
                  </div>
                ))}
                {subjectTime.length === 0 && <p className="text-[10.5px] text-muted">Log a focus session to see the split.</p>}
              </div>
            </div>
          </Card>

          <Card className="border-brand/15 bg-brand-soft/40 p-4">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand">
              <Timer className="h-3.5 w-3.5" /> Focus protocol
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-soft">
              45 minutes on, 10 off. Log the block from the timer in the top bar — the plan credits it automatically.
            </p>
            <p className="mt-2 flex items-center gap-2 text-[10.5px] text-muted">
              <Clock className="h-3 w-3" /> {Object.values(stats).filter((s) => s.completed).length} chapters completed overall
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add a study block"
        description="Custom blocks sit alongside the generated plan."
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary !py-2 text-xs">Cancel</button>
            <button onClick={submitTask} className="btn-primary !py-2 text-xs">Add to plan</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="task-title">What will you do?</label>
            <input id="task-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Revise Cash Flow format + solve 3 PYQs" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="task-subject">Subject</label>
              <select id="task-subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value, chapter: "" })}>
                {SUBJECTS.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="task-chapter">Chapter (optional)</label>
              <select id="task-chapter" className="input" value={form.chapter} onChange={(e) => setForm({ ...form, chapter: e.target.value })}>
                <option value="">—</option>
                {CHAPTERS.filter((c) => c.subject === form.subject).map((c) => (
                  <option key={c.id} value={c.id}>Ch {c.no} · {c.title.slice(0, 30)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="task-minutes">Minutes</label>
              <input id="task-minutes" type="number" min={10} max={240} className="input" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label" htmlFor="task-date">Date</label>
              <input id="task-date" type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
