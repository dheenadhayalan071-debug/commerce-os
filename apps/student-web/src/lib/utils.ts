export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");

export const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));

export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export const round1 = (n: number) => Math.round(n * 10) / 10;

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function formatMinutes(mins: number) {
  if (!mins) return "0m";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export const dayKey = (d: Date | string) =>
  (typeof d === "string" ? new Date(d) : d).toISOString().slice(0, 10);

export const todayKey = (d?: Date | string) => dayKey(d ?? new Date());

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export const addDays = (d: Date | string, n: number) => {
  const base = new Date(typeof d === "string" ? d : d.getTime());
  base.setDate(base.getDate() + n);
  return base;
};

export const daysBetween = (from: Date | string, to: Date | string) => {
  const a = new Date(typeof from === "string" ? from : from.getTime()).setHours(0, 0, 0, 0);
  const b = new Date(typeof to === "string" ? to : to.getTime()).setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86_400_000);
};

export const shortDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const weekday = (d: string | Date) => new Date(d).toLocaleDateString("en-IN", { weekday: "short" });

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export const initials = (name?: string | null) =>
  (name || "A")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "A";

export function downloadFile(filename: string, content: string, mime = "application/json") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const plural = (n: number, word: string, suffix = "s") => `${n} ${word}${n === 1 ? "" : suffix}`;

export function lastNDaysSafe(n: number) {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/**
 * Rupees with Indian grouping (1,00,000 not 100,000), written by hand.
 * `toLocaleString("en-IN")` depends on the ICU build, and the simulator renders on
 * both the server and the client — a mismatch there is a hydration error, not a typo.
 */
export function formatINR(value: number, digits = 2) {
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(digits);
  const [whole, fraction] = fixed.split(".");
  const lastThree = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${lastThree}` : lastThree;
  return `${negative ? "−" : ""}₹${grouped}${fraction ? `.${fraction}` : ""}`;
}

export function formatQty(value: number) {
  return Math.round(value).toString();
}
