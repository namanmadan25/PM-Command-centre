/**
 * Forecast Excel parsing service.
 * Uses the `xlsx` library (already installed) to parse workbooks uploaded by PMs.
 *
 * Expected workbook format (flexible — tries multiple conventions):
 *   Sheet name  → metric label (e.g. "Revenue", "DAU", "MTX Revenue")
 *   Columns     → Month | Forecast | Actual   (any order, case-insensitive)
 *
 * Falls back to positional parsing (col 0 = date, col 1 = forecast, col 2 = actual)
 * when header row is not recognized.
 */

import * as XLSX from "xlsx";
import { ForecastDataPoint, ForecastMetric, ParsedForecastSheet } from "@/lib/types";

// ── Helpers ────────────────────────────────────────────────────────────────────

function normalise(s: string): string {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
}

const DATE_ALIASES   = new Set(["month", "date", "period", "week", "quarter", "time"]);
const FORECAST_ALIASES = new Set(["forecast", "plan", "budget", "target", "fc", "projected"]);
const ACTUAL_ALIASES   = new Set(["actual", "actuals", "realized", "real", "achieved", "act"]);

function detectColumns(header: string[]): { dateIdx: number; forecastIdx: number; actualIdx: number } | null {
  let dateIdx = -1, forecastIdx = -1, actualIdx = -1;
  header.forEach((h, i) => {
    const n = normalise(h);
    if (DATE_ALIASES.has(n))     dateIdx     = i;
    if (FORECAST_ALIASES.has(n)) forecastIdx = i;
    if (ACTUAL_ALIASES.has(n))   actualIdx   = i;
  });
  if (dateIdx >= 0 && forecastIdx >= 0) return { dateIdx, forecastIdx, actualIdx };
  // fallback: assume first 3 columns
  return { dateIdx: 0, forecastIdx: 1, actualIdx: 2 };
}

function toNumber(v: unknown): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

function toLabel(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  return String(v).trim();
}

function detectUnit(sheetName: string, values: number[]): "currency" | "number" | "percent" {
  const n = normalise(sheetName);
  if (n.includes("revenue") || n.includes("rev") || n.includes("spend") || n.includes("arpdau") || n.includes("arppu")) return "currency";
  if (n.includes("rate") || n.includes("pct") || n.includes("percent") || n.includes("conversion") || n.includes("cr")) return "percent";
  if (values.length > 0 && Math.max(...values) < 1) return "percent";
  return "number";
}

function parseSheet(ws: XLSX.WorkSheet, sheetName: string): ForecastMetric | null {
  const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
  if (rows.length < 2) return null;

  // Find first non-empty row — treat as header candidate
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    if (rows[i].some((c) => c != null && String(c).trim() !== "")) {
      headerRowIdx = i;
      break;
    }
  }

  const headerRow = rows[headerRowIdx].map((c) => String(c ?? ""));
  const hasTextHeader = headerRow.some((h) => isNaN(Number(h)) && h.trim() !== "");
  const dataStartIdx  = hasTextHeader ? headerRowIdx + 1 : headerRowIdx;
  const cols          = detectColumns(hasTextHeader ? headerRow : ["month", "forecast", "actual"]);
  if (!cols) return null;

  const dataRows = rows.slice(dataStartIdx).filter((r) => r[cols.dateIdx] != null);

  const points: ForecastDataPoint[] = dataRows.map((row) => {
    const forecast = toNumber(row[cols.forecastIdx]) ?? 0;
    const actual   = cols.actualIdx >= 0 ? toNumber(row[cols.actualIdx]) : null;
    const variance    = actual != null ? actual - forecast : undefined;
    const variancePct = actual != null && forecast !== 0 ? (variance! / forecast) * 100 : undefined;
    return { date: toLabel(row[cols.dateIdx]), forecast, actual, variance, variancePct };
  }).filter((p) => p.date !== "" && p.forecast !== 0);

  if (points.length === 0) return null;

  const withActual   = points.filter((p) => p.actual != null);
  const ytdForecast  = withActual.reduce((s, p) => s + p.forecast, 0);
  const ytdActual    = withActual.reduce((s, p) => s + (p.actual ?? 0), 0);
  const ytdVariancePct = ytdForecast !== 0 ? ((ytdActual - ytdForecast) / ytdForecast) * 100 : 0;

  const sampleValues = points.map((p) => p.forecast).filter(Boolean);
  const unit = detectUnit(sheetName, sampleValues);

  return {
    id: normalise(sheetName),
    label: sheetName,
    unit,
    data: points,
    ytdForecast,
    ytdActual,
    ytdVariancePct,
  };
}

// ── Public API ─────────────────────────────────────────────────────────────────

export interface ParseWorkbookResult {
  sheets: ParsedForecastSheet[];
  error?: string;
}

export function parseWorkbook(buffer: ArrayBuffer): ParseWorkbookResult {
  try {
    const wb = XLSX.read(buffer, { type: "array", cellDates: true });

    const sheets: ParsedForecastSheet[] = [];
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      const metric = parseSheet(ws, sheetName);
      if (metric) sheets.push({ sheetName, metric });
    }

    if (sheets.length === 0) {
      return { sheets: [], error: "No parseable forecast data found. Make sure sheets have Month, Forecast, and Actual columns." };
    }
    return { sheets };
  } catch (e) {
    return { sheets: [], error: `Failed to read workbook: ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** Generate a sample workbook buffer for download / reference */
export function generateSampleWorkbook(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const revForecast = [3_800_000, 3_650_000, 4_100_000, 3_900_000, 4_200_000, 4_500_000, 4_300_000, 4_600_000, 4_400_000, 4_800_000, 5_000_000, 5_200_000];
  const revActual   = [3_720_000, 3_810_000, 3_980_000, 4_050_000, "", "", "", "", "", "", "", ""];

  const dauForecast = [2_000_000, 1_950_000, 2_050_000, 2_100_000, 2_080_000, 2_150_000, 2_200_000, 2_250_000, 2_300_000, 2_350_000, 2_400_000, 2_500_000];
  const dauActual   = [1_980_000, 1_920_000, 2_010_000, 1_842_300, "", "", "", "", "", "", "", ""];

  function addSheet(name: string, forecast: (number | string)[], actual: (number | string)[]) {
    const rows = [["Month", "Forecast", "Actual"], ...months.map((m, i) => [m, forecast[i], actual[i]])];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }

  addSheet("Revenue", revForecast, revActual);
  addSheet("DAU", dauForecast, dauActual);

  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}
