"use client";

import React from "react";
import { cn } from "@/lib/utils";

const PALETTE = ["#0b5d46", "#a9681f", "#6b3f6e", "#2b5d8a", "#a8412f", "#178c68", "#8a7a4a", "#4d6b60"];

export function AreaChart({
  data,
  height = 140,
  color = "#0b5d46",
  suffix = "",
  target,
}: {
  data: { label: string; value: number; hint?: string }[];
  height?: number;
  color?: string;
  suffix?: string;
  target?: number;
}) {
  // useId must run on every render — before the empty-state early return.
  const id = React.useId().replace(/:/g, "");
  if (!data.length) return <div className="h-32 rounded-xl bg-paper-deep/60" />;
  const max = Math.max(...data.map((d) => d.value), target ?? 0, 1);
  const W = 100;
  const H = 40;
  const step = data.length > 1 ? W / (data.length - 1) : W;
  const pts = data.map((d, i) => [i * step, H - (d.value / max) * (H - 4)]);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <div className="w-full">
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full">
          <defs>
            <linearGradient id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" y1={H * f} x2={W} y2={H * f} stroke="#ece6d9" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          ))}
          {target !== undefined && target > 0 && (
            <line
              x1="0"
              y1={H - (target / max) * (H - 4)}
              x2={W}
              y2={H - (target / max) * (H - 4)}
              stroke="#a9681f"
              strokeWidth="0.35"
              strokeDasharray="1.6 1.6"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path d={area} fill={`url(#g-${id})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {pts.map(([x, y], i) =>
            data[i].value > 0 ? <circle key={i} cx={x} cy={y} r="1.4" fill="#fff" stroke={color} strokeWidth="1.2" vectorEffect="non-scaling-stroke" /> : null
          )}
        </svg>
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted">
        <span>{data[0]?.label}</span>
        <span>
          peak {Math.max(...data.map((d) => d.value))}
          {suffix}
        </span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export function BarChart({
  data,
  height = 140,
  target,
  suffix = "m",
  color = "#0b5d46",
}: {
  data: { label: string; value: number }[];
  height?: number;
  target?: number;
  suffix?: string;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), target ?? 0, 1);
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => {
          const h = Math.max(2, Math.round((d.value / max) * 100));
          const isToday = i === data.length - 1;
          return (
            <div key={`${d.label}-${i}`} className="group relative flex flex-1 flex-col items-center justify-end gap-1.5" title={`${d.label}: ${d.value}${suffix}`}>
              <div className="w-full overflow-hidden rounded-md bg-paper-deep" style={{ height: "100%" }}>
                <div
                  className="w-full rounded-md transition-all duration-500"
                  style={{
                    height: `${h}%`,
                    marginTop: `${100 - h}%`,
                    background: isToday ? color : `${color}99`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted">
        {data.map((d, i) => (
          <span key={`${d.label}-l${i}`} className={cn("flex-1 text-center", i % 2 === 0 ? "" : "opacity-0 sm:opacity-100")}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Donut({
  segments,
  size = 132,
  thickness = 16,
  center,
  centerSub,
}: {
  segments: { label: string; value: number; color?: string }[];
  size?: number;
  thickness?: number;
  center?: React.ReactNode;
  centerSub?: React.ReactNode;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f0ebe0" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((s, i) => {
            const frac = s.value / total;
            const dash = frac * c;
            const el = (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color ?? PALETTE[i % PALETTE.length]}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {center ?? <span className="font-display text-xl font-semibold text-ink">{total}</span>}
        {centerSub && <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">{centerSub}</span>}
      </div>
    </div>
  );
}

export function Heatmap({ days }: { days: { date: string; minutes: number }[] }) {
  const weeks: { date: string; minutes: number }[][] = [];
  let current: { date: string; minutes: number }[] = [];
  days.forEach((d, i) => {
    current.push(d);
    if (current.length === 7 || i === days.length - 1) {
      weeks.push(current);
      current = [];
    }
  });
  const max = Math.max(1, ...days.map((d) => d.minutes));
  const shade = (m: number) => {
    if (m <= 0) return "#f1ece1";
    const level = Math.ceil((m / max) * 4);
    return ["#d8ece2", "#a9d4bf", "#5daa86", "#0b5d46"][Math.min(3, level - 1)];
  };
  return (
    <div className="flex gap-1 overflow-x-auto pb-1">
      {weeks.map((w, wi) => (
        <div key={wi} className="flex flex-col gap-1">
          {w.map((d) => (
            <div
              key={d.date}
              title={`${d.date} · ${d.minutes} min`}
              className="h-3 w-3 rounded-[3px] ring-1 ring-black/[0.03]"
              style={{ background: shade(d.minutes) }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SubjectBars({ rows }: { rows: { label: string; value: number; color?: string; meta?: string }[] }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="flex items-center gap-3">
          <div className="flex w-24 shrink-0 items-center gap-1.5 sm:w-32">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color ?? PALETTE[i % PALETTE.length] }} />
            <span className="truncate text-[11px] font-semibold text-ink-soft">{r.label}</span>
          </div>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.max(1, Math.min(100, r.value))}%`, background: r.color ?? PALETTE[i % PALETTE.length] }}
            />
          </div>
          <span className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-ink">{r.meta ?? `${Math.round(r.value)}%`}</span>
        </div>
      ))}
    </div>
  );
}

export const CHART_COLORS = PALETTE;
