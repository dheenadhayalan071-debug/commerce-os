"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { formatDuration, sceneAt, type ExplainerScript, type Scene } from "@/lib/video/scenes";

/* ------------------------------------------------------------------ */
/*  Canvas drawing                                                      */
/* ------------------------------------------------------------------ */

const PAPER = "#faf7f0";
const INK = "#16211c";
const MUTED = "#5c6b64";
const TRAP = "#a8435a";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function paint(
  ctx: CanvasRenderingContext2D,
  script: ExplainerScript,
  scene: Scene,
  within: number,
  w: number,
  h: number,
  still: boolean
) {
  const k = Math.min(w, h) / 720;
  const pad = Math.round(48 * k);
  const accent = scene.kind === "trap" ? TRAP : script.accent;

  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, PAPER);
  bg.addColorStop(1, "#f2ece0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.82, h * 0.06, 0, w * 0.82, h * 0.06, Math.max(w, h) * 0.75);
  glow.addColorStop(0, `${accent}1f`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (scene.kind === "open") {
    ctx.fillStyle = `${accent}12`;
    ctx.font = `700 ${Math.round(320 * k)}px ui-serif, Georgia, serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(String(script.chapterNo), w - pad, h - pad * 0.4);
    ctx.textAlign = "left";
  }

  // eyebrow
  ctx.fillStyle = accent;
  ctx.font = `600 ${Math.round(14 * k)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textBaseline = "alphabetic";
  const eyebrow = scene.eyebrow.toUpperCase();
  ctx.fillText(eyebrow, pad, pad + Math.round(14 * k));

  // headline
  const bodyFace = scene.kind === "idea" || scene.kind === "example" || scene.kind === "trap";
  const headSize = Math.round((bodyFace ? 34 : 52) * k);
  ctx.font = `${bodyFace ? 500 : 700} ${headSize}px ${bodyFace ? "ui-sans-serif, system-ui" : "ui-serif, Georgia"}, sans-serif`;
  ctx.fillStyle = INK;
  const headLines = wrap(ctx, scene.headline, w - pad * 2);
  const headLineHeight = headSize * 1.2;
  let y = pad + Math.round(14 * k) + headSize + Math.round(26 * k);
  const headBudget = Math.min(headLines.length, bodyFace ? 5 : 4);
  for (let i = 0; i < headBudget; i++) {
    if (still || i === 0) {
      ctx.fillText(headLines[i], pad, y);
    } else {
      // headline already fully drawn; no per-line stagger needed
      ctx.fillText(headLines[i], pad, y);
    }
    y += headLineHeight;
  }

  // items
  const items = scene.items ?? [];
  if (items.length) {
    y += Math.round(20 * k);
    const size = Math.round(20 * k);
    ctx.font = `400 ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const lineHeight = size * 1.55;
    const maxItems = Math.min(items.length, Math.floor((h - y - pad - 60 * k) / lineHeight));
    for (let i = 0; i < maxItems; i++) {
      const threshold = still ? 0 : (i + 0.55) / (items.length + 0.55);
      if (within < threshold) continue;
      const text = wrap(ctx, items[i], w - pad * 2 - 26 * k)[0] ?? items[i];
      ctx.fillStyle = accent;
      ctx.fillText(scene.kind === "mechanism" ? `${i + 1}` : "·", pad, y);
      ctx.fillStyle = MUTED;
      ctx.fillText(text, pad + 22 * k, y);
      y += lineHeight;
    }
  }

  // captions
  const caption = scene.lines[Math.min(scene.lines.length - 1, Math.floor(within * scene.lines.length))];
  if (caption) {
    const capSize = Math.round(17 * k);
    ctx.font = `400 ${capSize}px ui-sans-serif, system-ui, sans-serif`;
    const capLines = wrap(ctx, caption, w - pad * 2).slice(0, 3);
    let cy = h - pad - 18 * k - (capLines.length - 1) * capSize * 1.35;
    for (const line of capLines) {
      ctx.fillStyle = "#3b4a43";
      ctx.fillText(line, pad, cy);
      cy += capSize * 1.35;
    }
  }

  // progress
  const trackY = h - Math.round(10 * k);
  ctx.fillStyle = "#e2dbcc";
  ctx.fillRect(0, trackY, w, Math.round(4 * k));
  ctx.fillStyle = accent;
  ctx.fillRect(0, trackY, w * (still ? 1 : within), Math.round(4 * k));
}

/* ------------------------------------------------------------------ */
/*  Player                                                              */
/* ------------------------------------------------------------------ */

const SPEEDS = [0.75, 1, 1.25] as const;

export default function Explainer({ script, className }: { script: ExplainerScript; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);
  const tRef = useRef(0);
  const endWaitRef = useRef<(() => void) | null>(null);

  const reduced = useReducedMotion();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [voice, setVoice] = useState(true);
  const [captions, setCaptions] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(false);
  const spokenRef = useRef<number>(-1);

  const w = portrait ? 720 : 1280;
  const h = portrait ? 1280 : 720;
  const cursor = sceneAt(script, t);

  useEffect(() => {
    setPortrait(window.matchMedia("(max-width: 640px)").matches);
  }, []);

  const draw = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const at = sceneAt(script, time);
      paint(ctx, script, at.scene, at.within, w, h, Boolean(reduced));
    },
    [script, w, h, reduced]
  );

  // The single clock. Playback, scrubbing and recording all read from it.
  useEffect(() => {
    draw(tRef.current);
  }, [draw, portrait]);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.25, (now - lastRef.current) / 1000);
      lastRef.current = now;
      const next = Math.min(script.duration, tRef.current + dt * speed);
      tRef.current = next;
      setT(next);
      draw(next);
      if (next >= script.duration) {
        setPlaying(false);
        endWaitRef.current?.();
        endWaitRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, speed, script.duration, draw]);

  // Narration follows the scene, not the frame.
  useEffect(() => {
    if (!voice || reduced || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!playing) {
      window.speechSynthesis.cancel();
      return;
    }
    if (spokenRef.current === cursor.index) return;
    spokenRef.current = cursor.index;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cursor.scene.lines.join(". "));
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
    if (preferred) utter.voice = preferred;
    utter.lang = preferred?.lang ?? "en-IN";
    utter.rate = 0.95 * speed;
    window.speechSynthesis.speak(utter);
  }, [cursor.index, cursor.scene, playing, voice, speed, reduced]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const seek = (value: number) => {
    const clamped = Math.max(0, Math.min(script.duration, value));
    tRef.current = clamped;
    setT(clamped);
    spokenRef.current = -1;
    draw(clamped);
  };

  const toggle = () => {
    if (tRef.current >= script.duration) seek(0);
    setPlaying((p) => !p);
  };

  const canRecord =
    typeof window !== "undefined" &&
    typeof window.MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function";

  const record = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !canRecord || exporting) return;
    const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) =>
      window.MediaRecorder.isTypeSupported(m)
    );
    if (!mime) {
      setExportNote("This browser cannot record video. The transcript below covers the same ground.");
      return;
    }
    window.speechSynthesis?.cancel();
    setExportNote(null);
    setExporting(true);
    setVoice(false);
    seek(0);
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const finished = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
    });
    rec.start();
    setPlaying(true);
    await new Promise<void>((resolve) => {
      endWaitRef.current = resolve;
    });
    await new Promise((r) => setTimeout(r, 250));
    rec.stop();
    const blob = await finished;
    stream.getTracks().forEach((track) => track.stop());
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `commerce-os-ch${String(script.chapterNo).padStart(2, "0")}-${script.chapterId}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setExporting(false);
    setPlaying(false);
  };

  const captionText = cursor.scene.lines[
    Math.min(cursor.scene.lines.length - 1, Math.floor(cursor.within * cursor.scene.lines.length))
  ];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative overflow-hidden rounded-xl border border-line bg-paper-deep">
        <canvas
          ref={canvasRef}
          width={w}
          height={h}
          className="block h-auto w-full"
          role="img"
          aria-label={`Animated explainer for ${script.title}`}
        />
        {captions && captionText && (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-paper/95 to-transparent px-3 pb-2 pt-6 text-center text-[11px] font-medium leading-snug text-ink-soft sm:text-[12.5px]">
            {captionText}
          </p>
        )}
        {exporting && (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/70 text-[12px] font-semibold text-ink">
            Recording… keep this tab open
          </div>
        )}
      </div>

      <input
        type="range"
        min={0}
        max={script.duration}
        step={0.1}
        value={t}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Seek"
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-[var(--brand,#0b5d46)]"
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={toggle}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[11.5px] font-semibold text-paper transition hover:bg-brand-deep"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? "Pause" : t > 0 ? "Resume" : "Play"}
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            seek(0);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft transition hover:border-brand/40"
          aria-label="Restart"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <span className="px-1 font-mono text-[11px] tabular-nums text-muted">
          {formatDuration(t)} / {formatDuration(script.duration)}
        </span>
        <button
          onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed as (typeof SPEEDS)[number]) + 1) % SPEEDS.length])}
          className="rounded-lg border border-line px-2 py-1.5 text-[11px] font-semibold tabular-nums text-ink-soft transition hover:border-brand/40"
          aria-label={`Playback speed ${speed}x`}
        >
          {speed}×
        </button>
        <button
          onClick={() => setVoice((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition",
            voice ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted hover:text-ink"
          )}
          aria-pressed={voice}
        >
          {voice ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          Narration
        </button>
        <button
          onClick={() => setCaptions((c) => !c)}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition",
            captions ? "border-brand/40 bg-brand/5 text-brand" : "border-line text-muted hover:text-ink"
          )}
          aria-pressed={captions}
        >
          CC
        </button>
        <button
          onClick={record}
          disabled={!canRecord || exporting}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft transition hover:border-brand/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? "Recording…" : "Download"}
        </button>
      </div>

      <p className="text-[10.5px] leading-relaxed text-muted">
        {canRecord
          ? "Records in your browser — nothing is uploaded, and it keeps working without data."
          : "This browser cannot record video in-page; the transcript below covers the same ground."}
        {exportNote ? ` ${exportNote}` : ""}
        {reduced ? " Reduced motion is on, so scenes hold still and only the caption advances." : ""}
      </p>

      <details className="group rounded-xl border border-line bg-surface">
        <summary className="cursor-pointer list-none px-3 py-2 text-[11.5px] font-semibold text-ink-soft">
          Transcript · {script.scenes.length} scenes
        </summary>
        <ol className="space-y-2 border-t border-line px-3 py-2.5">
          {script.scenes.map((scene, i) => {
            const startAt = script.scenes.slice(0, i).reduce((sum, s) => sum + s.seconds, 0);
            return (
              <li key={`${scene.kind}-${i}`} className="text-[11.5px] leading-relaxed">
                <button
                  onClick={() => {
                    setPlaying(false);
                    seek(startAt);
                  }}
                  className="mr-2 font-mono text-[10.5px] tabular-nums text-brand hover:underline"
                >
                  {formatDuration(startAt)}
                </button>
                <span className="font-semibold text-ink">{scene.headline}</span>
                <span className="text-ink-soft"> — {scene.lines.join(" ")}</span>
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}
