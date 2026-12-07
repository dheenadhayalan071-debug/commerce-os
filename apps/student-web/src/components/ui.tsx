"use client";

import React from "react";
import { cn } from "@/lib/utils";

type Tone = "brand" | "ochre" | "plum" | "sky" | "rose" | "ink" | "muted";

const TONES: Record<Tone, { text: string; bg: string; soft: string; border: string; hex: string }> = {
  brand: { text: "text-brand", bg: "bg-brand", soft: "bg-brand-soft", border: "border-brand/25", hex: "#0b5d46" },
  ochre: { text: "text-ochre", bg: "bg-ochre", soft: "bg-ochre-soft", border: "border-ochre/25", hex: "#a9681f" },
  plum: { text: "text-plum", bg: "bg-plum", soft: "bg-plum-soft", border: "border-plum/25", hex: "#6b3f6e" },
  sky: { text: "text-sky", bg: "bg-sky", soft: "bg-sky-soft", border: "border-sky/25", hex: "#2b5d8a" },
  rose: { text: "text-rose", bg: "bg-rose", soft: "bg-rose-soft", border: "border-rose/25", hex: "#a8412f" },
  ink: { text: "text-ink", bg: "bg-ink", soft: "bg-paper-deep", border: "border-ink/20", hex: "#13211b" },
  muted: { text: "text-muted", bg: "bg-muted", soft: "bg-paper-deep", border: "border-line", hex: "#79857f" },
};

export const toneHex = (tone: Tone) => TONES[tone].hex;

export function Card({
  className,
  children,
  as: Tag = "div",
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { as?: "div" | "section" | "article" }) {
  return (
    <Tag className={cn("card", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="font-display text-[22px] font-semibold leading-tight tracking-tight text-ink sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({
  tone = "muted",
  children,
  className,
  dot,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  const t = TONES[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold", t.soft, t.text, t.border, className)}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", t.bg)} />}
      {children}
    </span>
  );
}

export function Progress({
  value,
  tone = "brand",
  className,
  height = "h-1.5",
  showLabel,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  height?: string;
  showLabel?: boolean;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("w-full", className)}>
      <div className={cn("w-full overflow-hidden rounded-full bg-paper-deep", height)}>
        <div className={cn("h-full rounded-full transition-all duration-500", TONES[tone].bg)} style={{ width: `${v}%` }} />
      </div>
      {showLabel && <p className="mt-1 text-[11px] font-medium text-muted">{Math.round(v)}%</p>}
    </div>
  );
}

export function Ring({
  value,
  size = 120,
  stroke = 10,
  tone = "brand",
  label,
  sublabel,
  track = "#eee8da",
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: Tone;
  label?: React.ReactNode;
  sublabel?: React.ReactNode;
  track?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={TONES[tone].hex}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
          style={{ transition: "stroke-dasharray 700ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {label ?? <span className="font-display text-2xl font-semibold text-ink">{Math.round(v)}</span>}
        {sublabel && <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">{sublabel}</span>}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  icon,
  tone = "ink",
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-line bg-surface p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
        {icon && <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", TONES[tone].soft, TONES[tone].text)}>{icon}</span>}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold leading-none text-ink">{value}</p>
      {sub && <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon}</div>}
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  size = "md",
  className,
}: {
  items: { id: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="View options"
      className={cn("inline-flex flex-wrap items-center gap-1 rounded-xl border border-line bg-paper-deep/60 p-1", className)}
    >
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => onChange(it.id)}
          className={cn(
            "rounded-lg font-semibold transition",
            size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs",
            value === it.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
          )}
          aria-pressed={value === it.id}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      // Keep keyboard focus inside the dialog.
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null || n === document.activeElement
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      target?.focus();
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      window.clearTimeout(t);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={panelRef}
        className={cn(
          "animate-fade-up max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-surface shadow-float sm:rounded-3xl",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg"
        )}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
          <div>
            <h3 id={titleId} className="font-display text-lg font-semibold text-ink">{title}</h3>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-paper-deep hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="sticky bottom-0 border-t border-line-soft bg-surface px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} />;
}

export function Avatar({ name, size = 32 }: { name?: string | null; size?: number }) {
  const letters = (name || "A")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-brand-soft font-semibold text-brand ring-1 ring-brand/10"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {letters || "A"}
    </span>
  );
}

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-medium text-paper opacity-0 transition group-hover:opacity-100">
        {label}
      </span>
    </span>
  );
}
