/**
 * WBR (Weekly Business Review) Utilities
 * EA Week definition: Sunday–Saturday
 */

import type { RedashRow } from "@/hooks/useRedashActuals";
import type { WBRFieldMap } from "@/lib/appSettings";

// ── Field mapping ─────────────────────────────────────────────────────────────
// Maps canonical WBR field names → possible Redash column names (first match wins).
// Adjust these if Redash returns different column names.
export const REDASH_FIELD_MAP = {
  installs:      ["installs", "new_installs", "daily_installs", "install"],
  dau:           ["dau", "daily_active_users", "active_users", "DAU"],
  gross_revenue: ["gross_revenue", "daily_gross_revenue", "daily_revenue", "revenue", "total_revenue"],
} as const;

export type WBRFieldKey = keyof typeof REDASH_FIELD_MAP;

// ── Daily row ─────────────────────────────────────────────────────────────────

export interface WBRDailyRow {
  date:          string; // YYYY-MM-DD
  installs:      number;
  dau:           number;
  gross_revenue: number;
}

// ── Weekly aggregate ──────────────────────────────────────────────────────────

export interface WBRWeekData {
  weekStart:    string; // YYYY-MM-DD (Sunday)
  weekEnd:      string; // YYYY-MM-DD (Saturday)
  installs:     number; // avg daily installs
  dau:          number; // avg daily DAU
  grossRevenue: number; // avg daily gross revenue
  arpu:         number; // grossRevenue / dau
}

// ── Range filter options ──────────────────────────────────────────────────────

export type WBRRange = "last_2" | "last_7" | "last_14" | "last_28" | "last_52" | "ytd";

export const WBR_RANGE_OPTIONS: { value: WBRRange; label: string }[] = [
  { value: "last_2",  label: "Last 2 weeks"  },
  { value: "last_7",  label: "Last 7 weeks"  },
  { value: "last_14", label: "Last 14 weeks" },
  { value: "last_28", label: "Last 28 weeks" },
  { value: "last_52", label: "Last 52 weeks" },
  { value: "ytd",     label: "YTD"           },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Sunday of the EA week that contains `date` (UTC-safe) */
export function getEAWeekStart(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay()); // rewind to Sunday
  return d;
}

/** Saturday of the EA week that contains `date` */
export function getEAWeekEnd(date: Date): Date {
  const start = getEAWeekStart(date);
  start.setUTCDate(start.getUTCDate() + 6);
  return start;
}

/** Returns true only if all 7 days (Sun–Sat) are present in availableDates */
export function isCompletedEAWeek(weekStart: string, availableDates: Set<string>): boolean {
  const start = new Date(weekStart + "T00:00:00Z");
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    if (!availableDates.has(toISODate(d))) return false;
  }
  return true;
}

/** Resolve a value from a metrics map using a list of candidate column names */
export function resolveField(metrics: Record<string, number>, candidates: readonly string[]): number {
  for (const name of candidates) {
    if (name in metrics && !isNaN(metrics[name])) return metrics[name];
    // case-insensitive fallback
    const lower = name.toLowerCase();
    for (const key of Object.keys(metrics)) {
      if (key.toLowerCase() === lower) return metrics[key];
    }
  }
  return 0;
}

/** Map a raw Redash row to a canonical WBR daily row.
 *  If fieldOverrides provides an exact column name for a metric, it is tried first. */
export function mapRedashRow(row: RedashRow, fieldOverrides?: Partial<WBRFieldMap>): WBRDailyRow {
  const resolve = (key: WBRFieldKey) => {
    const override = fieldOverrides?.[key]?.trim();
    const candidates: readonly string[] = override
      ? [override, ...REDASH_FIELD_MAP[key]]
      : REDASH_FIELD_MAP[key];
    return resolveField(row.metrics, candidates);
  };
  return {
    date:          row.date,
    installs:      resolve("installs"),
    dau:           resolve("dau"),
    gross_revenue: resolve("gross_revenue"),
  };
}

/** Aggregate 7 daily rows into one WBRWeekData */
export function aggregateWeeklyMetrics(weekStart: string, dailyRows: WBRDailyRow[]): WBRWeekData {
  const start = new Date(weekStart + "T00:00:00Z");
  const end   = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const weekEnd = toISODate(end);

  const rows = dailyRows.filter(r => r.date >= weekStart && r.date <= weekEnd);
  const n = rows.length || 1;

  const installs     = rows.reduce((s, r) => s + r.installs, 0) / n;
  const dau          = rows.reduce((s, r) => s + r.dau, 0) / n;
  const grossRevenue = rows.reduce((s, r) => s + r.gross_revenue, 0) / n;
  const arpu         = dau > 0 ? grossRevenue / dau : 0;

  return { weekStart, weekEnd, installs, dau, grossRevenue, arpu };
}

/** WoW delta: (current − previous) / previous → as decimal (0.05 = 5%) */
export function calculateWoWDelta(previous: number, current: number): number {
  if (previous === 0) return 0;
  return (current - previous) / previous;
}

/** Format a WBR metric value for display */
export function formatWBRValue(field: "installs" | "dau" | "grossRevenue" | "arpu", value: number): string {
  switch (field) {
    case "installs":
    case "dau":
      return Math.round(value).toLocaleString("en-US");
    case "grossRevenue":
      return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case "arpu":
      return "$" + value.toFixed(4);
  }
}

/** Format a delta (decimal) as a percentage string with sign */
export function formatDelta(delta: number): string {
  const abs = Math.abs(delta * 100).toFixed(2);
  return delta >= 0 ? `${abs}%` : `-${abs}%`;
}

/** Format weekStart (YYYY-MM-DD) as DD/MM/YY for column header */
export function formatWeekLabel(weekStart: string): string {
  const [y, m, d] = weekStart.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}

/** Format week range as DD/MM/YY–DD/MM/YY */
export function formatWeekRange(weekStart: string, weekEnd: string): string {
  // Use plain hyphen to avoid encoding issues in CSV / clipboard on Windows
  return `${formatWeekLabel(weekStart)}-${formatWeekLabel(weekEnd)}`;
}

// ── Main builder ──────────────────────────────────────────────────────────────

/**
 * Given all daily rows from Redash, return completed EA weeks sorted oldest→newest.
 * A week is completed only if all 7 days are present in the data.
 */
export function buildCompletedWeeks(dailyRows: WBRDailyRow[]): WBRWeekData[] {
  if (!dailyRows.length) return [];

  const availableDates = new Set(dailyRows.map(r => r.date));

  // Collect all unique week-start dates from the data
  const weekStartSet = new Set<string>();
  for (const row of dailyRows) {
    const d = new Date(row.date + "T00:00:00Z");
    weekStartSet.add(toISODate(getEAWeekStart(d)));
  }

  const completed: WBRWeekData[] = [];
  for (const ws of weekStartSet) {
    if (isCompletedEAWeek(ws, availableDates)) {
      completed.push(aggregateWeeklyMetrics(ws, dailyRows));
    }
  }

  // Sort oldest → newest
  return completed.sort((a, b) => a.weekStart.localeCompare(b.weekStart));
}

/** Apply a date-range filter to an array of completed weeks (sorted oldest→newest) */
export function applyWBRRange(weeks: WBRWeekData[], range: WBRRange): WBRWeekData[] {
  if (!weeks.length) return [];

  if (range === "ytd") {
    const year = new Date().getUTCFullYear();
    return weeks.filter(w => w.weekStart.startsWith(String(year)));
  }

  const count = {
    last_2:  2,
    last_7:  7,
    last_14: 14,
    last_28: 28,
    last_52: 52,
  }[range];

  return weeks.slice(-count);
}

// ── Export helpers ────────────────────────────────────────────────────────────

/** WBR metric row descriptor */
export const WBR_METRICS: { key: "installs" | "dau" | "grossRevenue" | "arpu"; label: string; tooltip: string }[] = [
  {
    key: "installs",
    label: "Daily Installs",
    tooltip: "Weekly average of daily new installs. Only fully completed Sunday–Saturday weeks are included.",
  },
  {
    key: "dau",
    label: "Average DAU",
    tooltip: "Weekly average of Daily Active Users (DAU). Only fully completed Sunday–Saturday weeks are included.",
  },
  {
    key: "grossRevenue",
    label: "Daily Gross Revenue",
    tooltip: "Weekly average of daily gross revenue across all platforms. Only fully completed Sunday–Saturday weeks are included.",
  },
  {
    key: "arpu",
    label: "ARPU",
    tooltip: "Average Revenue Per User = Average Daily Gross Revenue ÷ Average DAU. Calculated after weekly aggregation.",
  },
];

/** Generate CSV content for the WBR table */
/** Generate WBR CSV in Week-on-Week tabular format (Last Week | This Week | Delta) */
export function generateWBRCSV(weeks: WBRWeekData[]): string {
  if (!weeks.length) return "";

  const last2 = weeks.slice(-2);
  const hasPrev = last2.length === 2;
  const prev = hasPrev ? last2[0] : null;
  const curr = last2[last2.length - 1];

  const prevLabel = prev ? formatWeekLabel(prev.weekStart) : "";
  const currLabel = formatWeekLabel(curr.weekStart);

  const lines: string[] = [];

  // Title
  lines.push('"Week on Week"');
  lines.push("");

  // Header row
  if (hasPrev) {
    lines.push(`"Metric","${prevLabel}","${currLabel}","Delta"`);
  } else {
    lines.push(`"Metric","${currLabel}"`);
  }

  // Data rows
  for (const m of WBR_METRICS) {
    const currVal = formatWBRValue(m.key, curr[m.key]);
    if (hasPrev && prev) {
      const prevVal  = formatWBRValue(m.key, prev[m.key]);
      const delta    = formatDelta(calculateWoWDelta(prev[m.key], curr[m.key]));
      lines.push(`"${m.label}","${prevVal}","${currVal}","${delta}"`);
    } else {
      lines.push(`"${m.label}","${currVal}"`);
    }
  }

  // Footer notes
  lines.push("");
  if (hasPrev && prev) {
    lines.push(`"Last Week: ${formatWeekRange(prev.weekStart, prev.weekEnd)} | This Week: ${formatWeekRange(curr.weekStart, curr.weekEnd)}"`);
  } else {
    lines.push(`"This Week: ${formatWeekRange(curr.weekStart, curr.weekEnd)}"`);
  }
  lines.push(`"Exported: ${new Date().toISOString()}"`);
  lines.push(`"Note: Only fully completed Sunday-Saturday weeks are included. Latest incomplete week is excluded."`);

  // Prepend UTF-8 BOM so Excel reads the file correctly on all platforms
  return "\uFEFF" + lines.join("\n");
}

/** Generate a shareable tab-separated WBR summary — pastes into spreadsheets with columns intact */
export function generateWBRSummary(weeks: WBRWeekData[]): string {
  if (weeks.length < 2) return "Insufficient data for WBR summary.";

  const prev = weeks[weeks.length - 2];
  const curr = weeks[weeks.length - 1];

  // Tab-separated so pasting into Excel/Sheets splits into columns automatically
  const lines = [
    "Week on Week",
    `Last Week: ${formatWeekRange(prev.weekStart, prev.weekEnd)} | This Week: ${formatWeekRange(curr.weekStart, curr.weekEnd)}`,
    "",
    `Metric\tLast Week\tThis Week\tDelta`,
    ...WBR_METRICS.map(m => {
      const pv = prev[m.key];
      const cv = curr[m.key];
      const d  = calculateWoWDelta(pv, cv);
      // formatDelta already includes + or - sign; don't add a second one
      return `${m.label}\t${formatWBRValue(m.key, pv)}\t${formatWBRValue(m.key, cv)}\t${formatDelta(d)}`;
    }),
    "",
    `Exported: ${new Date().toISOString()}`,
    "Note: Only fully completed Sunday-Saturday weeks are included.",
  ];

  return lines.join("\n");
}
