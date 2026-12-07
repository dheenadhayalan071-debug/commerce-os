"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUp, Bot, BookmarkPlus, Lightbulb, ListChecks, Loader2, MessageSquare, RotateCcw, Sparkles, Target, User } from "lucide-react";
import { useStudent } from "@/lib/store";
import { CHAPTERS, CHAPTERS_BY_ID } from "@/content/chapters";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { lessonFor } from "@/content/lessons";
import { Badge, Card, Segmented } from "@/components/ui";

import { cn } from "@/lib/utils";

const Markdown = dynamic(() => import("@/components/markdown"), {
  ssr: false,
  loading: () => <div className="h-24 animate-pulse rounded-xl bg-paper-deep/60" aria-hidden="true" />,
});

type Msg = { role: "user" | "assistant"; content: string; ts?: number };
type Mode = "explain" | "hint" | "check" | "predict" | "plan";

const MODE_META: Record<Mode, { label: string; icon: React.ReactNode; placeholder: string }> = {
  explain: { label: "Explain", icon: <Sparkles className="h-3.5 w-3.5" />, placeholder: "Explain the sacrificing ratio with an example…" },
  hint: { label: "Hint only", icon: <Lightbulb className="h-3.5 w-3.5" />, placeholder: "I'm stuck on this journal entry — nudge me, don't solve it…" },
  check: { label: "Check answer", icon: <Target className="h-3.5 w-3.5" />, placeholder: "Paste your answer and I'll mark it like a CBSE examiner…" },
  predict: { label: "Predict paper", icon: <ListChecks className="h-3.5 w-3.5" />, placeholder: "Predict the 6-mark questions from this chapter…" },
  plan: { label: "Study plan", icon: <MessageSquare className="h-3.5 w-3.5" />, placeholder: "Build me a 3-day revision plan for this subject…" },
};

export default function TutorPage() {
  const { profile, notes, saveNote, toast } = useStudent();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("explain");
  const [subject, setSubject] = useState("ACC");
  const [chapterId, setChapterId] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const chapter = chapterId ? CHAPTERS_BY_ID[chapterId] : null;
  const subjects = profile?.selected_subject_codes ?? ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"];

  useEffect(() => {
    try {
      const raw = localStorage.getItem("artha.tutor.history");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          setMessages(parsed.slice(-30));
          return;
        }
      }
    } catch {}
    setMessages([
      {
        role: "assistant",
        content:
          "I'm your CBSE Commerce tutor. Pick a chapter, choose a mode, and ask anything — I answer in exam-ready form with working notes, formulas and the traps examiners look for.\n\n**Try:** “Explain the difference between a receipts & payments account and an income & expenditure account.”",
      },
    ]);
  }, []);

  useEffect(() => {
    const seedRaw = sessionStorage.getItem("artha.tutor.seed");
    if (!seedRaw) return;
    sessionStorage.removeItem("artha.tutor.seed");
    try {
      const seed = JSON.parse(seedRaw);
      if (seed.chapterId) {
        const ch = CHAPTERS_BY_ID[seed.chapterId];
        if (ch) {
          setSubject(ch.subject);
          setChapterId(ch.id);
        }
      }
      if (seed.prompt) send(seed.prompt);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!messages.length) return;
    try {
      localStorage.setItem("artha.tutor.history", JSON.stringify(messages.slice(-30)));
    } catch {}
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  const buildContext = () => {
    if (!chapter) {
      return `Active subject: ${SUBJECT_BY_CODE[subject]?.name} (CBSE ${SUBJECT_BY_CODE[subject]?.cbseCode}).`;
    }
    const lesson = lessonFor(chapter.id);
    return [
      `Subject: ${SUBJECT_BY_CODE[chapter.subject].name} (${SUBJECT_BY_CODE[chapter.subject].cbseCode})`,
      `Chapter ${chapter.no}: ${chapter.title}`,
      `Summary: ${chapter.summary}`,
      `Key value points: ${chapter.keyPoints.join(" | ")}`,
      chapter.formulas?.length ? `Formulas: ${chapter.formulas.map((f) => `${f.label}: ${f.expr}`).join(" | ")}` : "",
      lesson ? `Lesson excerpt: ${lesson.markdown.replace(/[#*|>`]/g, " ").slice(0, 1400)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || streaming) return;
    const userMsg: Msg = { role: "user", content: text, ts: Date.now() };
    const history = messages.filter((m) => m.content).map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, userMsg, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);
    setProvider(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          context: buildContext(),
          mode,
          language: profile?.ui_language ?? "en",
          history: history.slice(-8),
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("text/event-stream") && res.body) {
        setProvider(res.headers.get("x-llm-provider"));
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";
          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const json = JSON.parse(payload);
              const delta = json?.choices?.[0]?.delta?.content ?? "";
              if (delta) {
                acc += delta;
                setMessages((prev) => {
                  const next = [...prev];
                  next[next.length - 1] = { role: "assistant", content: acc };
                  return next;
                });
              }
            } catch {
              /* ignore malformed keep-alives */
            }
          }
        }
        if (!acc) {
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = { role: "assistant", content: "The model returned an empty response. Try rephrasing the question." };
            return next;
          });
        }
      } else {
        const data = await res.json();
        setProvider(data.provider ?? "fallback");
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: data.answer ?? "No answer returned." };
          return next;
        });
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: "Connection dropped. Check your network and try again." };
          return next;
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  };

  const suggestions = chapter
    ? [
        `Explain ${chapter.title} in simple terms`,
        `What formats do I need for ${chapter.title}?`,
        `Give me 3 board questions on this chapter`,
        `What are the most common mistakes here?`,
      ]
    : ["Difference between capital and revenue expenditure", "Explain the multiplier with an example", "How do I structure a 6-mark answer?"];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <Card className="flex h-[calc(100vh-8.5rem)] min-h-[560px] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-paper">
            <Bot className="h-4 w-4" />
          </span>
          <div className="mr-auto">
            <p className="text-[13px] font-semibold text-ink">ArthaClass tutor</p>
            <p className="text-[10px] text-muted">
              {provider ? `Live · ${provider}` : "Grounded in CBSE 2026–27 marking practice"}
            </p>
          </div>
          <button
            onClick={() => {
              setMessages([{ role: "assistant", content: "Fresh start. What are we mastering today?" }]);
              localStorage.removeItem("artha.tutor.history");
            }}
            className="btn-ghost !px-2 !py-1.5 text-[11px]"
            title="Clear chat"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>
        </div>

        <div className="border-b border-line-soft px-4 py-2.5">
          <Segmented
            size="sm"
            value={mode}
            onChange={(m) => setMode(m)}
            items={(Object.keys(MODE_META) as Mode[]).map((m) => ({ id: m, label: <span className="flex items-center gap-1">{MODE_META[m].icon}{MODE_META[m].label}</span> }))}
          />
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((m, i) => (
            <div key={i} className={cn("flex gap-2.5", m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "assistant" && (
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Bot className="h-3.5 w-3.5" />
                </span>
              )}
              <div
                className={cn(
                  "max-w-[86%] rounded-2xl px-3.5 py-2.5",
                  m.role === "user" ? "bg-ink text-paper" : "border border-line bg-paper/70 text-ink"
                )}
              >
                {m.role === "assistant" ? (
                  m.content ? (
                    <Markdown className="text-[13px] leading-relaxed">{m.content}</Markdown>
                  ) : (
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">
                      <Loader2 className="h-3 w-3 animate-spin" /> Thinking through the marking scheme…
                    </span>
                  )
                ) : (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{m.content}</p>
                )}
                {m.role === "assistant" && m.content && chapter && (
                  <button
                    onClick={() => {
                      const existing = notes[chapter.id] ?? "";
                      saveNote(chapter.id, `${existing}\n\n## Tutor note\n${m.content}`.trim());
                      toast("Saved to chapter notes");
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand hover:underline"
                  >
                    <BookmarkPlus className="h-3 w-3" /> Save to notes
                  </button>
                )}
              </div>
              {m.role === "user" && (
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
                  <User className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-line px-3 py-3">
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-brand-500">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={MODE_META[mode].placeholder}
              className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] leading-relaxed text-ink outline-none placeholder:text-muted/70"
            />
            <button
              onClick={() => (streaming ? abortRef.current?.abort() : send())}
              disabled={!streaming && !input.trim()}
              className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition", streaming ? "bg-rose text-paper" : "bg-brand text-paper disabled:opacity-40")}
              aria-label={streaming ? "Stop" : "Send"}
            >
              {streaming ? <span className="block h-3 w-3 rounded-[2px] bg-paper" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 px-1 text-[10px] text-muted">
            Enter to send · Shift+Enter for a new line. AI can make mistakes — verify weightages with the official syllabus.
          </p>
        </div>
      </Card>

      <aside className="space-y-3">
        <Card className="p-4">
          <p className="eyebrow">Context</p>
          <label className="label mt-2">Subject</label>
          <select
            aria-label="Tutor subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setChapterId("");
            }}
            className="input !py-2 text-[12px]"
          >
            {SUBJECTS.filter((s) => subjects.includes(s.code) || s.code === subject).map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
          <label className="label mt-2">Chapter</label>
          <select aria-label="Tutor chapter" value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="input !py-2 text-[12px]">
            <option value="">Whole subject</option>
            {CHAPTERS.filter((c) => c.subject === subject).map((c) => (
              <option key={c.id} value={c.id}>Ch {c.no} · {c.title.slice(0, 34)}</option>
            ))}
          </select>
          {chapter && (
            <div className="mt-3 rounded-xl border border-line bg-paper/60 p-3">
              <p className="text-[11.5px] font-semibold text-ink">{chapter.title}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{chapter.summary}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <Badge tone="brand">{chapter.marks}m</Badge>
                <Badge tone="muted">{chapter.keyPoints.length} value points</Badge>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <p className="eyebrow">Ask this instead</p>
          <div className="mt-2 space-y-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-left text-[11px] font-medium text-ink-soft hover:border-brand/30 hover:text-ink"
              >
                {s}
              </button>
            ))}
          </div>
        </Card>

        <Card className="border-brand/15 bg-brand-soft/40 p-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand">
            <Lightbulb className="h-3.5 w-3.5" /> How to use it
          </p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
            <li>• <strong>Explain</strong> for concepts and formats.</li>
            <li>• <strong>Hint only</strong> when you want to solve it yourself.</li>
            <li>• <strong>Check answer</strong> to get examiner-style feedback.</li>
            <li>• <strong>Predict paper</strong> before a unit test.</li>
          </ul>
        </Card>
      </aside>
    </div>
  );
}
