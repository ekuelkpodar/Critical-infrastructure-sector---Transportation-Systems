import type { SuppressionStatus } from "@atlas/types";

const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatCompact(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e12) return `${nf1.format(v / 1e12)} trillion`;
  if (a >= 1e9) return `${nf1.format(v / 1e9)} billion`;
  if (a >= 1e6) return `${nf1.format(v / 1e6)} million`;
  return nf0.format(v);
}

// Source units carry a scale ("thousand short tons"). Displayed values are scaled out so a reader never multiplies in their head.
const SCALED: Record<string, { factor: number; unit: string; money?: boolean }> = {
  "thousand short tons": { factor: 1e3, unit: "short tons" },
  "million short ton-miles": { factor: 1e6, unit: "short ton-miles" },
  "million revenue ton-miles": { factor: 1e6, unit: "revenue ton-miles" },
  "million 2017 dollars": { factor: 1e6, unit: "in 2017 dollars", money: true },
  "billion current dollars": { factor: 1e9, unit: "in current dollars", money: true },
  "billion chained 2017 dollars": { factor: 1e9, unit: "in chained 2017 dollars", money: true },
  "current dollars": { factor: 1, unit: "in current dollars", money: true },
  "current dollars per year": { factor: 1, unit: "per year", money: true },
  "current dollars per job": { factor: 1, unit: "per job", money: true },
  "current dollars per week": { factor: 1, unit: "per week", money: true },
};

/** Format a value with its unit. Missing values are rendered as an em dash - never as 0. */
export function formatValue(v: number | null | undefined, unit?: string, opts: { compact?: boolean } = {}): string {
  if (v === null || v === undefined) return "—";
  const compact = opts.compact ?? true;
  const s = unit ? SCALED[unit] : undefined;
  if (s) {
    const scaled = Number((v * s.factor).toPrecision(15));   // removes binary noise from the multiplication only
    const n = compact ? formatCompact(scaled) : nf0.format(scaled);
    return s.money ? (scaled < 0 ? `-$${n.replace("-", "")}` : `$${n}`) : n;
  }
  switch (unit) {
    case "dollars per gallon": return `$${v.toFixed(2)}`;
    case "percent": return `${nf1.format(v)}%`;
    case "percent change": return `${v > 0 ? "+" : ""}${nf1.format(v)}%`;
    case "index (2000 = 100)": return nf1.format(v);
    default: return compact && Math.abs(v) >= 1e6 ? formatCompact(v) : nf0.format(v);
  }
}

/** The unit that belongs beside a value printed by `formatValue`. */
export function unitLabel(unit?: string): string {
  if (!unit || unit === "percent" || unit === "percent change") return "";
  if (SCALED[unit]) return SCALED[unit].unit;
  if (unit === "dollars per gallon") return "per gallon";
  return unit;
}

/** The unit in words, for headings and unit columns. Matches the scale `formatValue` prints, so a value is never read 1,000 times too large. */
export const unitWords = (unit = ""): string => SCALED[unit]?.unit ?? unit;

export function formatPeriod(period: string, type?: string): string {
  if (/^\d{4}-\d{2}$/.test(period)) return `${MONTHS[Number(period.slice(5)) - 1]} ${period.slice(0, 4)}`;
  if (/^FY\d{4}$/.test(period)) return `fiscal year ${period.slice(2)}`;
  if (type === "interval") return period.replace("/", " to ");
  if (type === "cycle") return period.replace("-", "–");
  return period;
}

export function humanize(key: string): string {
  const s = key.replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function suppressionLabel(s: SuppressionStatus | string): string {
  switch (s) {
    case "suppressed_by_source": return "Withheld by the source";
    case "suppressed_by_platform": return "Suppressed by the Atlas (too few reporters)";
    case "not_available": return "Not available";
    default: return "";
  }
}

export function cx(...parts: (string | false | null | undefined)[]): string { return parts.filter(Boolean).join(" "); }
