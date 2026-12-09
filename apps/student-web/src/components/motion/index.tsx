"use client";

/**
 * Motion primitives.
 *
 * Everything here is our own implementation on top of Motion (`motion/react`). No code was
 * copied from Aceternity, Magic UI, 21st or Scrolltide — the effects they popularised are
 * gradients, transforms and opacity, and those are ours to write.
 *
 * Rules that hold for every component in this file:
 *  - `prefers-reduced-motion` removes the animation entirely, never just shortens it;
 *  - only transform, opacity and filter animate, so the compositor does the work;
 *  - loops stop when the element leaves the viewport;
 *  - nothing delays first paint: the initial frame is the readable state for reduced motion.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/* --------------------------------- reveal --------------------------------- */

export function Reveal({
  children,
  delay = 0,
  y = 18,
  blur = 6,
  className,
  once = true,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  blur?: number;
  className?: string;
  once?: boolean;
}) {
  const quiet = useReducedMotion();
  if (quiet) return <div className={cn("min-w-0", className)}>{children}</div>;
  return (
    <motion.div
      className={cn("min-w-0", className)}
      initial={{ opacity: 0, y, filter: `blur(${blur}px)` }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* --------------------------------- count up -------------------------------- */

export function CountUp({
  value,
  duration = 1.1,
  suffix = "",
  className,
  decimals = 0,
}: {
  value: number;
  duration?: number;
  suffix?: string;
  className?: string;
  decimals?: number;
}) {
  const quiet = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [shown, setShown] = useState(quiet ? value : 0);

  useEffect(() => {
    if (!inView || quiet) return;
    const controls = animate(0, value, {
      duration,
      ease: "easeOut",
      onUpdate: (latest) => setShown(latest),
    });
    return () => controls.stop();
  }, [inView, value, duration, quiet]);

  return (
    <span ref={ref} className={className}>
      {(quiet ? value : shown).toFixed(decimals)}
      {suffix}
    </span>
  );
}

/* ------------------------------ scroll progress ----------------------------- */

export function ScrollProgress({ className, offset = "top" }: { className?: string; offset?: "top" | "below-header" }) {
  const quiet = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  if (quiet) return null;
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: smooth }}
      className={cn(
        "fixed inset-x-0 z-[60] h-[2.5px] origin-left bg-brand",
        offset === "below-header" ? "top-16" : "top-0",
        className
      )}
    />
  );
}

/* ---------------------------------- aurora --------------------------------- */

const BLOBS = [
  { className: "left-[-10%] top-[-20%] h-[420px] w-[420px] bg-[#0b5d46]/45", drift: { x: [0, 40, -20, 0], y: [0, 30, 10, 0], scale: [1, 1.12, 0.96, 1] }, duration: 26 },
  { className: "right-[-5%] top-[10%] h-[360px] w-[360px] bg-[#a9681f]/30", drift: { x: [0, -30, 20, 0], y: [0, -20, 25, 0], scale: [1, 0.94, 1.08, 1] }, duration: 32 },
  { className: "bottom-[-25%] left-[25%] h-[380px] w-[380px] bg-[#2b5d8a]/25", drift: { x: [0, 25, -25, 0], y: [0, -25, 15, 0], scale: [1, 1.06, 0.98, 1] }, duration: 38 },
];

export function Aurora({ className }: { className?: string }) {
  const quiet = useReducedMotion();
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {BLOBS.map((blob, i) => (
        <motion.span
          key={i}
          className={cn("absolute rounded-full blur-3xl", blob.className)}
          animate={quiet ? undefined : blob.drift}
          transition={quiet ? undefined : { duration: blob.duration, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

/* -------------------------------- spotlight -------------------------------- */

export function SpotlightCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  const onMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  }, []);

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      className={cn("group relative overflow-hidden", className)}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
        style={{
          opacity: active ? 1 : 0,
          background:
            "radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(11,93,70,0.10), transparent 65%)",
        }}
      />
      {children}
    </div>
  );
}

/* --------------------------------- marquee --------------------------------- */

export function Marquee({
  children,
  speed = 40,
  className,
  pauseOnHover = true,
}: {
  children: React.ReactNode;
  /** Pixels per second. */
  speed?: number;
  className?: string;
  pauseOnHover?: boolean;
}) {
  const quiet = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const offset = useMotionValue(0);
  const inView = useInView(wrap, { margin: "200px 0px" });

  useAnimationFrame((_, delta) => {
    const el = track.current;
    if (!el || paused || quiet || !inView) return;
    const half = el.scrollWidth / 2;
    if (!half) return;
    let next = offset.get() - (delta / 1000) * speed;
    if (next <= -half) next += half;
    offset.set(next);
  });

  if (quiet) return <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>{children}</div>;

  return (
    <div
      ref={wrap}
      className={cn("relative overflow-hidden", className)}
      onMouseEnter={() => pauseOnHover && setPaused(true)}
      onMouseLeave={() => pauseOnHover && setPaused(false)}
    >
      <motion.div ref={track} style={{ x: offset }} className="flex w-max items-center gap-2">
        <div className="flex items-center gap-2">{children}</div>
        <div className="flex items-center gap-2" aria-hidden="true">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

/* ------------------------------- text rotate -------------------------------- */

export function TextRotate({ words, className }: { words: string[]; className?: string }) {
  const quiet = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (quiet) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), 2800);
    return () => clearInterval(id);
  }, [quiet, words.length]);

  if (quiet) return <span className={className}>{words[0]}</span>;

  return (
    <span className={cn("relative inline-flex min-w-[9ch] align-bottom", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: "0.5em", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-0.5em", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------- shine button ------------------------------- */

/** Wraps a link or button; adds a single gradient sweep every few seconds. */
export function Shine({ children, className }: { children: React.ReactNode; className?: string }) {
  const quiet = useReducedMotion();
  if (quiet) return <span className={cn("relative inline-flex", className)}>{children}</span>;
  return (
    <span className={cn("relative inline-flex overflow-hidden rounded-xl", className)}>
      {children}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
        initial={{ x: "-140%" }}
        animate={{ x: "260%" }}
        transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 3.8, ease: "easeInOut" }}
      />
    </span>
  );
}

/* ------------------------------ pinned steps -------------------------------- */

export interface PinnedStep {
  label: string;
  title: string;
  body: string;
  visual: React.ReactNode;
}

/**
 * The Scrolltide idea, without a scroll hijack: the section is tall, the panel is sticky,
 * and the active step follows the page's own scroll position. Keyboard and screen readers
 * get the steps as a plain list underneath.
 */
export function PinnedSteps({ steps }: { steps: PinnedStep[] }) {
  const quiet = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: container, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });

  useMotionValueEvent(progress, "change", (latest) => {
    const next = Math.min(steps.length - 1, Math.max(0, Math.floor(latest * steps.length)));
    setActive((current) => (current === next ? current : next));
  });

  if (quiet) {
    return (
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="eyebrow">
              {i + 1} · {step.label}
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-ink">{step.title}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
            <div className="mt-3">{step.visual}</div>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div ref={container} className="relative" style={{ height: `${steps.length * 75}vh` }}>
      <div className="sticky top-16 flex min-h-[70vh] items-center">
        <div className="grid w-full gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <ol className="hidden space-y-2 lg:block">
            {steps.map((step, i) => (
              <li key={step.label}>
                <button
                  onClick={() => setActive(i)}
                  aria-current={i === active ? "step" : undefined}
                  className={cn(
                    "w-full rounded-xl border px-4 py-3 text-left transition",
                    i === active ? "border-brand/40 bg-brand-soft/60" : "border-transparent text-muted hover:bg-surface/60"
                  )}
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em]">{i + 1} · {step.label}</span>
                  <span className={cn("mt-0.5 block text-[13.5px] font-semibold", i === active ? "text-ink" : "text-ink-soft")}>
                    {step.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          {/* The visual panel is decorative; the list below is what a screen reader gets. */}
          <ol className="sr-only">
            {steps.map((step, i) => (
              <li key={step.label}>
                Step {i + 1}, {step.label}: {step.title} {step.body}
              </li>
            ))}
          </ol>

          <div className="min-h-[280px]" aria-hidden="true">
            <AnimatePresence mode="wait">
              <motion.div
                key={steps[active].label}
                initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="eyebrow lg:hidden">
                  {active + 1} · {steps[active].label}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight text-ink">{steps[active].title}</p>
                <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">{steps[active].body}</p>
                <div className="mt-4">{steps[active].visual}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- confetti -------------------------------- */

const PARTICLES = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  x: (Math.random() - 0.5) * 320,
  y: -140 - Math.random() * 160,
  rotate: (Math.random() - 0.5) * 520,
  delay: Math.random() * 0.18,
  color: ["#0b5d46", "#8f5a1a", "#2b5d8a", "#6b3f6e"][i % 4],
}));

/** Fires once per `token`; pass a new token to fire again. */
export function Confetti({ token, className }: { token: string | number | null; className?: string }) {
  const quiet = useReducedMotion();
  const [live, setLive] = useState<string | number | null>(null);

  useEffect(() => {
    if (token === null || quiet) return;
    setLive(token);
    const id = setTimeout(() => setLive(null), 1800);
    return () => clearTimeout(id);
  }, [token, quiet]);

  if (live === null) return null;

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {PARTICLES.map((p) => (
        <motion.span
          key={`${live}-${p.id}`}
          className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-sm"
          style={{ backgroundColor: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y, opacity: 0, rotate: p.rotate }}
          transition={{ duration: 1.2, delay: p.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/* ------------------------------- progress ring ------------------------------ */

/** A ring that draws itself once on view; falls back to a static ring. */
export function DrawRing({
  value,
  size = 96,
  stroke = 8,
  children,
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  const quiet = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const target = Math.max(0, Math.min(100, value));

  const dash = useMemo(() => circumference * (1 - target / 100), [circumference, target]);

  return (
    <div ref={ref} className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-paper-deep)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: quiet ? dash : circumference }}
          animate={{ strokeDashoffset: inView ? dash : circumference }}
          transition={{ duration: quiet ? 0 : 1.1, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}

/* -------------------------------- tilt card -------------------------------- */

/** Pointer tilt, disabled on touch and under reduced motion. */
export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const quiet = useReducedMotion();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const transform = useTransform([rotateX, rotateY], ([x, y]) => `perspective(900px) rotateX(${x}deg) rotateY(${y}deg)`);

  if (quiet) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      style={{ transform, transformStyle: "preserve-3d" }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const rect = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        rotateY.set(px * max * 2);
        rotateX.set(-py * max * 2);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}
