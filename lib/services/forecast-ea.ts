/**
 * EA / PvZ2 Forecast Excel Parser
 *
 * Handles the March Estimate (and future July/October/January estimates) workbook.
 *
 * Expected sheets:
 *  - "Summary"   : High-level KPIs across FY years (rows = metrics, cols = FY years)
 *  - "Cforecast" : Day-wise revenue attribution (Recpack, Special Events, etc.)
 *  - "Dates"     : EA financial calendar + PvZ2 content calendar
 *
 * EA Fiscal Year convention:
 *  - FY27 = April 1 2026 → March 31 2027
 *  - Week starts on Sunday
 *
 * Estimate vintages: March → July → October → January
 */

import * as XLSX from "xlsx";
import {
  EAForecastFile,
  EAFiscalYear,
  SummaryRow,
  CforecastRow,
  ContentCalendarEntry,
  EstimateVintage,
  VINTAGE_LABELS,
  WeeklyCforecast,
} from "@/lib/types";

// ── Constants & helpers ────────────────────────────────────────────────────────

function normKey(s: unknown): string {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function toNum(v: unknown): number {
  if (v == null || v === "" || v === "-") return 0;
  const n = Number(String(v).replace(/[$,\s]/g, ""));
  return isNaN(n) ? 0 : n;
}

function toNumOrNull(v: unknown): number | null {
  if (v == null || v === "" || v === "-") return null;
  const n = Number(String(v).replace(/[$,\s]/g, ""));
  return isNaN(n) ? null : n;
}

/** Parse Excel serial date or JS Date or date string to ISO string */
function parseDate(v: unknown): string | null {
  if (v == null) return null;
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    return v.toISOString().split("T")[0];
  }
  if (typeof v === "number") {
    // Excel serial date — convert manually (epoch: Jan 1 1900)
    try {
      // xlsx stores serial dates; use XLSX utils if available, else manual calc
      const xlsxDate = (XLSX.SSF as unknown as { parse_date_code?: (n: number) => { y: number; m: number; d: number } | null }).parse_date_code;
      if (xlsxDate) {
        const d = xlsxDate(v);
        if (d) {
          const mo = String(d.m).padStart(2, "0");
          const da = String(d.d).padStart(2, "0");
          return `${d.y}-${mo}-${da}`;
        }
      }
      // Fallback: manual Excel serial -> JS Date
      const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899
      const ms = excelEpoch.getTime() + v * 86400000;
      const d2 = new Date(ms);
      if (!isNaN(d2.getTime())) return d2.toISOString().split("T")[0];
    } catch { /* ignore */ }
    return null;
  }
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return null;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
  }
  return null;
}

/** Detect FY label from various formats: "FY27", "FY2027", "FY27E", "27", etc. */
function parseFYLabel(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  const m = s.match(/FY\s*(\d{2,4})E?/i);
  if (m) {
    const n = parseInt(m[1]);
    const yy = n > 100 ? n % 100 : n;
    return `FY${yy.toString().padStart(2, "0")}`;
  }
  return null;
}

/** Determine if an FY is an estimate from label markers ("E", "e") or from position */
function isEstimateLabel(raw: string): boolean {
  return /E$/i.test(raw.trim()) || /estimate/i.test(raw);
}

/** EA fiscal year: FY27 starts April 1 2026, week starts Sunday */
function fyLabelToCalYear(fyLabel: string): number {
  const m = fyLabel.match(/\d+/);
  if (!m) return 2025;
  const yy = parseInt(m[0]);
  // FY27 → calendar year 2026 (start year of April)
  return yy > 50 ? 1900 + yy - 1 : 2000 + yy - 1;
}

function detectUnit(label: string): "currency" | "number" | "percent" {
  const n = normKey(label);
  if (/revenue|rev|spend|arpdau|arppu|ltv|arpu/.test(n)) return "currency";
  if (/rate|pct|percent|conversion|cr|churn|retention/.test(n)) return "percent";
  return "number";
}

// ── Revenue attribution column matcher ────────────────────────────────────────

const ATTR_PATTERNS: Array<{ key: keyof CforecastRow; aliases: string[] }> = [
  { key: "recpack",          aliases: ["recpack", "rec pack", "recurringpack", "recurpack", "rp"] },
  { key: "specialEvents",    aliases: ["specialevents", "special events", "specev", "specialevent", "events"] },
  { key: "blackmarket",      aliases: ["blackmarket", "black market", "blackmkt", "blkmarket"] },
  { key: "crates",           aliases: ["crates", "crate"] },
  { key: "vault",            aliases: ["vault"] },
  { key: "lto",              aliases: ["lto", "limitedtimeoffer", "limitedtime", "limited time offer", "limited time"] },
  { key: "baseline",         aliases: ["baseline", "base line"] },
  { key: "additionalRevenue",aliases: ["additionalrevenuefromsalesevents", "additional revenue from sales events", "additionalrevenue", "additional revenue", "additional rev", "addlrevenue", "addrev", "additionalrev", "addl revenue"] },
  { key: "mtxRevenue",       aliases: ["totalmtxrevenue", "total mtx revenue", "mtxrevenue", "mtx revenue", "totalmtx", "total mtx", "mtxtotal", "mtxtotalrevenue", "mtxrev", "mtx", "mtxnetbookings", "mtx net bookings", "mtx_revenue", "mtxnet"] },
  // adRevenue must come BEFORE totalRevenue so "Total Ad Revenue" matches here first
  { key: "adRevenue",        aliases: ["totaladrevenue", "total ad revenue", "adrevenue", "ad revenue", "ads revenue", "advertising revenue", "adrev", "ad rev", "adsrev", "advertising", "ad_revenue"] },
  { key: "totalRevenue",     aliases: ["totalrevenue", "total revenue", "totrev", "grandtotal", "totalrev", "revenue"] },
  { key: "dau",              aliases: ["dau", "avgdau", "dailyactiveusers", "averagedau", "avg dau"] },
  { key: "installs",         aliases: ["installs", "install", "dailyinstalls", "daily installs"] },
];

function matchAttrCol(header: unknown): keyof CforecastRow | null {
  const n = normKey(header);
  if (!n) return null;
  for (const { key, aliases } of ATTR_PATTERNS) {
    // Exact match always wins; prefix-match only for aliases ≥ 8 chars to avoid false positives
    if (aliases.some((a) => n === a || (a.length >= 8 && n.startsWith(a)))) return key;
  }
  return null;
}

// ── Transposed summary parser ──────────────────────────────────────────────────
// Handles format where FY labels are in a column and metrics are column headers:
//   FY    | Avg DAU    | MTX_REVENUE | AD_REVENUE | Total Revenue
//   FY23  | 1,486,647  | $12.26      | $6.92      | $19.18
//   FY24  | ...

function parseTransposedSummary(
  rawText: unknown[][],
  rawNums: unknown[][],
): { fyLabels: string[]; estimateFYs: string[]; rows: SummaryRow[] } | null {
  // Find which column contains FY labels in multiple rows
  const maxCols = Math.max(...rawText.map((r) => r.length));
  let fyCol = -1;
  let fyRowMap: Record<number, string> = {}; // rowIdx → FY label
  let headerRowIdx = -1;

  for (let j = 0; j < maxCols; j++) {
    const hits: Record<number, string> = {};
    for (let i = 0; i < rawText.length; i++) {
      const cell = rawText[i]?.[j];
      const fy = parseFYLabel(cell);
      if (fy) hits[i] = fy;
    }
    if (Object.keys(hits).length >= 3) {
      fyCol = j;
      fyRowMap = hits;
      break;
    }
  }

  if (fyCol === -1) return null;

  // Header row = the row just before the first FY data row
  const fyRowIndices = Object.keys(fyRowMap).map(Number).sort((a, b) => a - b);
  headerRowIdx = fyRowIndices[0] - 1;
  if (headerRowIdx < 0) headerRowIdx = 0;

  // Read metric column headers from the header row
  const headerRow = rawText[headerRowIdx];
  const metricCols: Array<{ col: number; label: string }> = [];
  for (let j = 0; j < (headerRow?.length ?? 0); j++) {
    if (j === fyCol) continue;
    const label = String(headerRow[j] ?? "").trim();
    if (label && label.length >= 2 && !/^[-=_]+$/.test(label)) {
      metricCols.push({ col: j, label });
    }
  }

  if (metricCols.length === 0) return null;

  // Build FY list
  const fyLabels = [...new Set(Object.values(fyRowMap))].sort();
  const estimateFYs = fyRowIndices
    .filter((i) => isEstimateLabel(String(rawText[i][fyCol] ?? "")))
    .map((i) => fyRowMap[i]);

  // Build SummaryRows — one per metric column
  const rows: SummaryRow[] = [];
  for (const { col, label } of metricCols) {
    const values: Record<string, number | null> = {};
    for (const [rowStr, fy] of Object.entries(fyRowMap)) {
      const rowIdx = Number(rowStr);
      const numRow = rawNums[rowIdx] ?? rawText[rowIdx];
      const rawVal = numRow[col];
      values[fy] = typeof rawVal === "number" ? rawVal : toNumOrNull(rawText[rowIdx]?.[col]);
    }
    if (Object.values(values).every((v) => v === null)) continue;
    rows.push({ metricLabel: label, unit: detectUnit(label), values });
  }

  return { fyLabels, estimateFYs, rows };
}

// ── Summary sheet parser ───────────────────────────────────────────────────────

function parseSummarySheet(ws: XLSX.WorkSheet): { fyLabels: string[]; estimateFYs: string[]; rows: SummaryRow[] } {
  // Use raw:true for numbers, raw:false for text — read twice and merge
  const rawText: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false });
  const rawNums: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true });
  if (rawText.length < 2) return { fyLabels: [], estimateFYs: [], rows: [] };

  // Scan ALL rows to find the one with the most FY-year labels (most robust)
  let headerIdx = -1;
  let fyColMap: Record<number, string> = {};
  let bestCount = 0;

  for (let i = 0; i < rawText.length; i++) {
    const row = rawText[i];
    const hits: Record<number, string> = {};

    for (let j = 0; j < row.length; j++) {
      const cell = row[j];
      // Primary: parseFYLabel handles "FY27", "FY2027", "FY27E"
      const label = parseFYLabel(cell);
      if (label) { hits[j] = label; continue; }
      // Fallback: bare year numbers like "21", "2024", "27E"
      const s = String(cell ?? "").trim().replace(/\s+/g, "");
      const m = s.match(/^(\d{2,4})[Ee]?$/);
      if (m) {
        const n = parseInt(m[1]);
        const yy = n > 1000 ? n - 2000 : n; // 2024→24, 24→24
        if (yy >= 20 && yy <= 35) hits[j] = `FY${yy.toString().padStart(2, "0")}`;
      }
    }

    if (Object.keys(hits).length > bestCount) {
      bestCount = Object.keys(hits).length;
      headerIdx = i;
      fyColMap = hits;
    }
  }

  if (headerIdx === -1 || bestCount < 2) {
    // Try transposed format: FY labels in a single column, metrics as column headers
    // e.g. Row: "FY", "Avg DAU", "MTX_REVENUE", "AD_REVENUE", "Total Revenue"
    //      Row: "FY23", 1486647, $12.26, $6.92, $19.18
    const transposed = parseTransposedSummary(rawText, rawNums);
    if (transposed) {
      console.debug("[EA Parser] Summary: parsed transposed format —", transposed.rows.length, "metric rows, FYs:", transposed.fyLabels);
      return transposed;
    }
    console.debug("[EA Parser] Summary: no FY header found — rows scanned:", rawText.length);
    return { fyLabels: [], estimateFYs: [], rows: [] };
  }

  console.debug("[EA Parser] Summary: header at row", headerIdx, "FY cols:", fyColMap);

  // Build ordered FY list
  const fyColEntries = Object.entries(fyColMap)
    .map(([colStr, label]) => ({ col: Number(colStr), label }))
    .sort((a, b) => a.col - b.col);
  const fyLabels = fyColEntries.map((e) => e.label);

  // Detect which FYs are estimates from the raw header cell text (look for "E" suffix)
  const estimateFYs = fyColEntries
    .filter(({ col }) => isEstimateLabel(String(rawText[headerIdx][col] ?? "")))
    .map((e) => e.label);

  // Parse metric rows — use rawNums for values (avoids formatted string issues)
  const rows: SummaryRow[] = [];
  // Metric label is always in col 0, but sometimes col 1 if col 0 is a row number
  const labelCol = (() => {
    // Heuristic: find first non-FY, non-numeric column in header row
    for (let j = 0; j < rawText[headerIdx].length; j++) {
      if (!fyColMap[j]) return j;
    }
    return 0;
  })();

  for (let i = headerIdx + 1; i < rawText.length; i++) {
    const textRow = rawText[i];
    const numRow  = rawNums[i] ?? textRow;
    const label = String(textRow[labelCol] ?? "").trim();
    if (!label || /^[-=_]+$/.test(label) || label.length < 2) continue;

    const values: Record<string, number | null> = {};
    fyColEntries.forEach(({ col, label: fy }) => {
      // Prefer raw numeric value; fall back to text-parsed
      const rawVal = numRow[col];
      values[fy] = typeof rawVal === "number" ? rawVal : toNumOrNull(textRow[col]);
    });

    if (Object.values(values).every((v) => v === null)) continue;

    rows.push({ metricLabel: label, unit: detectUnit(label), values });
  }

  console.debug("[EA Parser] Summary: parsed", rows.length, "metric rows, FYs:", fyLabels);
  return { fyLabels, estimateFYs, rows };
}

// ── Cforecast sheet parser ─────────────────────────────────────────────────────

function parseCforecastSheet(ws: XLSX.WorkSheet, estimateFYs: string[]): { rows: CforecastRow[]; debug: CforecastDebugInfo } {
  const emptyDebug: CforecastDebugInfo = { headerRowIndex: -1, headerRowRaw: [], dateColIdx: 0, detectedCols: {}, unmappedCols: {}, fyColIdx: -1, weekColIdx: -1, totalRowsParsed: 0 };
  const rawText: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false });
  const rawNums: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true });
  if (rawText.length < 2) return { rows: [], debug: emptyDebug };

  // Scan up to 40 rows to find the header row
  let headerIdx = -1;
  let dateColIdx = 0;
  let attrColMap: Record<number, keyof CforecastRow> = {};
  let fyColIdx = -1;
  let weekColIdx = -1;

  for (let i = 0; i < Math.min(rawText.length, 40); i++) {
    const row = rawText[i];
    let hasDate = false;
    let hasAttr = false;
    const attrHits: Record<number, keyof CforecastRow> = {};
    let dateIdx = -1;
    let fyIdx = -1;
    let wkIdx = -1;

    row.forEach((cell, j) => {
      const n = normKey(cell);
      if (["date", "day", "weekstart", "weekdate", "startdate"].includes(n)) {
        hasDate = true;
        dateIdx = j;
      }
      if (/^fy\d{2,4}$/.test(n) || n === "fy" || n === "fiscalyear" || n === "year" || n === "financialyear" || n === "financial year" || n === "financialyr") fyIdx = j;
      if (["week", "weekno", "weeknum", "eaweek", "weeknumber", "wk", "weekofupdate", "week of update", "weekofFY", "week of fy", "weekoffy", "weekfy", "financialweek"].includes(n)) wkIdx = j;
      const matched = matchAttrCol(cell);
      if (matched) { attrHits[j] = matched; hasAttr = true; }
    });

    if (hasDate || hasAttr) {
      headerIdx = i;
      dateColIdx = dateIdx !== -1 ? dateIdx : 0;
      attrColMap = attrHits;
      fyColIdx = fyIdx;
      weekColIdx = wkIdx !== -1 ? wkIdx : -1;
      break;
    }
  }

  // Build debug info
  const headerRowRaw = headerIdx >= 0
    ? (rawText[headerIdx] as unknown[]).map((c) => String(c ?? ""))
    : [];
  const detectedCols: Record<string, string> = {};
  Object.entries(attrColMap).forEach(([col, key]) => {
    detectedCols[col] = `${key} ← "${headerRowRaw[Number(col)]}"`;
  });
  const unmappedCols: Record<string, string> = {};
  headerRowRaw.forEach((h, j) => {
    if (h && !attrColMap[j] && j !== dateColIdx && j !== fyColIdx && j !== weekColIdx) {
      unmappedCols[String(j)] = h;
    }
  });

  if (headerIdx === -1) {
    console.debug("[EA Parser] Cforecast: no header found in first 40 rows");
    return { rows: [], debug: emptyDebug };
  }
  console.debug("[EA Parser] Cforecast: header at row", headerIdx, "attrs:", Object.keys(attrColMap).length, "dateCol:", dateColIdx);
  console.debug("[EA Parser] Cforecast detected:", detectedCols);
  console.debug("[EA Parser] Cforecast UNMAPPED cols:", unmappedCols);

  const rows: CforecastRow[] = [];
  let eaWeekCounter = 1;
  let lastSunday = "";

  for (let i = headerIdx + 1; i < rawText.length; i++) {
    const textRow = rawText[i];
    const numRow  = rawNums[i] ?? textRow;

    // Parse date — try both text and raw (Excel serial numbers)
    const dateStr = parseDate(numRow[dateColIdx]) ?? parseDate(textRow[dateColIdx]);
    if (!dateStr) continue;

    // Determine FY
    let fy = "FY27";
    if (fyColIdx >= 0 && textRow[fyColIdx]) {
      fy = parseFYLabel(textRow[fyColIdx]) ?? fy;
    } else {
      const d = new Date(dateStr);
      const month = d.getMonth() + 1;
      const calYear = d.getFullYear();
      const fyYear = month >= 4 ? calYear + 1 : calYear;
      fy = `FY${String(fyYear).slice(-2)}`;
    }

    // EA week tracking
    const d = new Date(dateStr + "T00:00:00");
    const dayOfWeek = d.getDay();
    if (dayOfWeek === 0 && dateStr !== lastSunday) {
      if (lastSunday && new Date(dateStr) > new Date(lastSunday)) eaWeekCounter++;
      lastSunday = dateStr;
    }
    const eaWeek = weekColIdx >= 0 ? (toNum(numRow[weekColIdx]) || eaWeekCounter) : eaWeekCounter;

    // Parse attribution values — prefer raw numeric, fall back to text
    const attrValues: Partial<CforecastRow> = {};
    Object.entries(attrColMap).forEach(([colStr, key]) => {
      const col = Number(colStr);
      const rawVal = numRow[col];
      const val = typeof rawVal === "number" ? rawVal : toNum(textRow[col]);
      (attrValues as Record<string, number>)[key] = val;
    });

    const recpack          = (attrValues.recpack          as number) ?? 0;
    const specialEvents    = (attrValues.specialEvents    as number) ?? 0;
    const blackmarket      = (attrValues.blackmarket      as number) ?? 0;
    const crates           = (attrValues.crates           as number) ?? 0;
    const vault            = (attrValues.vault            as number) ?? 0;
    const lto              = (attrValues.lto              as number) ?? 0;
    const baseline         = (attrValues.baseline         as number) ?? 0;
    const additionalRevenue= (attrValues.additionalRevenue as number) ?? 0;
    const adRevenue        = (attrValues.adRevenue        as number) ?? 0;
    const computedMTX      = recpack + specialEvents + blackmarket + crates + vault + lto + baseline + additionalRevenue;
    // Use whichever is larger: direct column or computed sum (guards against partial column detection)
    const directMTX        = (attrValues.mtxRevenue as number) ?? 0;
    const mtxRevenue       = Math.max(directMTX, computedMTX);
    const directTotal      = (attrValues.totalRevenue as number) ?? 0;
    const totalRevenue     = Math.max(directTotal, mtxRevenue + adRevenue);
    const dau              = attrValues.dau != null ? (attrValues.dau as number) : undefined;
    const installs         = attrValues.installs != null ? (attrValues.installs as number) : undefined;

    rows.push({
      date: dateStr, fy, eaWeek, isEstimate: estimateFYs.includes(fy),
      recpack, specialEvents, blackmarket, crates, vault, lto, baseline, additionalRevenue,
      mtxRevenue, adRevenue, totalRevenue,
      ...(dau !== undefined && { dau }),
      ...(installs !== undefined && { installs }),
    });
  }

  console.debug("[EA Parser] Cforecast: parsed", rows.length, "rows, FYs:", [...new Set(rows.map(r => r.fy))]);
  return { rows, debug: { headerRowIndex: headerIdx, headerRowRaw, dateColIdx, detectedCols, unmappedCols, fyColIdx, weekColIdx, totalRowsParsed: rows.length } };
}

// ── Multi-header Est_Finance parser ────────────────────────────────────────────
// Handles sheets where row 1 has metric group names (merged/sparse) like
// "MTX NET BOOKINGS", "DAU", "Total Ad Revenue", "Total Revenue"
// and row 2 has FY sub-columns like "Week", date, "FY27", "FY28", "FY29" repeating.

function matchMetricToField(metric: string): keyof CforecastRow | null {
  const n = normKey(metric);
  // Exclude sub-breakdowns that would double-count with totals
  if (/offerwall/.test(n) && !/arpdau/.test(n)) return null;  // "Ad Revenue (Offerwall)" — sub-breakdown
  if (/indirect/.test(n) && !/arpdau/.test(n)) return null;   // "Ad Revenue (Indirect)" — sub-breakdown
  // Map ARPDAU metrics to their own fields
  if (/mtxarpdau|mtx\s*arpdau/.test(n)) return "mtxArpdau";
  if (/progm|programm/.test(n) && /arpdau/.test(n)) return "programmaticAdArpdau";
  if (/owarpdau|ow\s*arpdau|offerwallarp/.test(n)) return "owArpdau";
  // Now try standard ATTR_PATTERNS
  const attrMatch = matchAttrCol(metric);
  if (attrMatch) return attrMatch;
  // Additional fuzzy matching for multi-header group names
  if (/mtxnetbook/.test(n)) return "mtxRevenue";
  return null;
}

function parseMultiHeaderCforecast(
  ws: XLSX.WorkSheet,
  estimateFYs: string[],
): { rows: CforecastRow[]; debug: CforecastDebugInfo } {
  const emptyDebug: CforecastDebugInfo = { headerRowIndex: -1, headerRowRaw: [], dateColIdx: 0, detectedCols: {}, unmappedCols: {}, fyColIdx: -1, weekColIdx: -1, totalRowsParsed: 0 };
  const rawText: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false });
  const rawNums: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true });
  if (rawText.length < 3) return { rows: [], debug: emptyDebug };

  // Step 1: Find a row with ≥3 FY labels (the sub-header row)
  let subHeaderIdx = -1;
  let fyLabelsInRow: Record<number, string> = {};

  for (let i = 0; i < Math.min(rawText.length, 10); i++) {
    const row = rawText[i];
    const hits: Record<number, string> = {};
    for (let j = 0; j < row.length; j++) {
      const fy = parseFYLabel(row[j]);
      if (fy) hits[j] = fy;
    }
    if (Object.keys(hits).length >= 3) {
      subHeaderIdx = i;
      fyLabelsInRow = hits;
      break;
    }
  }

  if (subHeaderIdx === -1) return { rows: [], debug: emptyDebug };

  // Step 2: Read metric group names from the row above (fill-forward for merged cells)
  const metricRowIdx = subHeaderIdx > 0 ? subHeaderIdx - 1 : -1;
  const metricRow = metricRowIdx >= 0 ? rawText[metricRowIdx] : [];
  const metricMap: Record<number, string> = {};
  let lastMetric = "";
  for (let j = 0; j < Math.max(metricRow.length, Object.keys(fyLabelsInRow).length > 0 ? Math.max(...Object.keys(fyLabelsInRow).map(Number)) + 1 : 0); j++) {
    const cell = String(metricRow[j] ?? "").trim();
    if (cell && cell.length >= 2) lastMetric = cell;
    metricMap[j] = lastMetric;
  }

  // Step 3: Find date column and week column in the sub-header row
  let dateColIdx = -1;
  let weekColIdx = -1;
  const subRow = rawText[subHeaderIdx];
  for (let j = 0; j < subRow.length; j++) {
    const n = normKey(subRow[j]);
    if (["date", "day", "weekstart", "weekdate", "startdate"].includes(n)) dateColIdx = j;
    if (["week", "weekno", "weeknum", "eaweek", "weeknumber", "wk", "financialweek"].includes(n)) weekColIdx = j;
  }
  // If no explicit date column, look for a column with date-like values in first data row
  if (dateColIdx === -1 && rawText.length > subHeaderIdx + 1) {
    const firstDataRow = rawNums[subHeaderIdx + 1] ?? rawText[subHeaderIdx + 1];
    for (let j = 0; j < firstDataRow.length; j++) {
      if (!fyLabelsInRow[j] && parseDate(firstDataRow[j])) {
        dateColIdx = j;
        break;
      }
    }
  }

  // Step 4: Build column map: col → { metric field, FY }
  const colMap: Record<number, { field: keyof CforecastRow; fy: string }> = {};
  const detectedCols: Record<string, string> = {};
  const unmappedCols: Record<string, string> = {};

  for (const [colStr, fy] of Object.entries(fyLabelsInRow)) {
    const col = Number(colStr);
    const metricName = metricMap[col] || "";
    const field = matchMetricToField(metricName);
    if (field) {
      colMap[col] = { field, fy };
      detectedCols[colStr] = `${field}[${fy}] ← "${metricName}"`;
    } else if (metricName) {
      // Check if intentionally skipped (sub-breakdowns included in totals)
      const n = normKey(metricName);
      const intentionallySkipped = /offerwall/.test(n) || /indirect/.test(n);
      if (intentionallySkipped) {
        detectedCols[colStr] = `(skip)[${fy}] ← "${metricName}" (included in Total)`;
      } else {
        unmappedCols[colStr] = `${metricName}[${fy}]`;
      }
    }
  }

  console.debug("[EA Parser] MultiHeader: sub-header at row", subHeaderIdx, "detected:", Object.keys(colMap).length, "cols");
  console.debug("[EA Parser] MultiHeader detected:", detectedCols);
  console.debug("[EA Parser] MultiHeader UNMAPPED:", unmappedCols);

  if (Object.keys(colMap).length === 0) return { rows: [], debug: emptyDebug };

  // Step 5: Parse data rows
  const rows: CforecastRow[] = [];
  let eaWeekCounter = 1;
  let lastSunday = "";

  for (let i = subHeaderIdx + 1; i < rawText.length; i++) {
    const textRow = rawText[i];
    const numRow = rawNums[i] ?? textRow;

    // Parse date
    let dateStr: string | null = null;
    if (dateColIdx >= 0) {
      dateStr = parseDate(numRow[dateColIdx]) ?? parseDate(textRow[dateColIdx]);
    }
    if (!dateStr) continue;

    // EA week tracking
    const d = new Date(dateStr + "T00:00:00");
    const dayOfWeek = d.getDay();
    if (dayOfWeek === 0 && dateStr !== lastSunday) {
      if (lastSunday && new Date(dateStr) > new Date(lastSunday)) eaWeekCounter++;
      lastSunday = dateStr;
    }
    const eaWeek = weekColIdx >= 0 ? (toNum(numRow[weekColIdx]) || eaWeekCounter) : eaWeekCounter;

    // Group column values by FY
    const fyData: Record<string, Partial<CforecastRow>> = {};
    for (const [colStr, { field, fy }] of Object.entries(colMap)) {
      const col = Number(colStr);
      const rawVal = numRow[col];
      const val = typeof rawVal === "number" ? rawVal : toNum(textRow[col]);
      if (!fyData[fy]) fyData[fy] = {};
      (fyData[fy] as Record<string, number>)[field] = val;
    }

    // Emit one CforecastRow per FY
    for (const [fy, data] of Object.entries(fyData)) {
      const mtxRevenue = (data.mtxRevenue as number) ?? 0;
      const adRevenue = (data.adRevenue as number) ?? 0;
      const totalRevenue = (data.totalRevenue as number) ?? Math.max(0, mtxRevenue + adRevenue);
      const dau = data.dau != null ? (data.dau as number) : undefined;
      const installs = data.installs != null ? (data.installs as number) : undefined;
      const mtxArpdau = data.mtxArpdau != null ? (data.mtxArpdau as number) : undefined;
      const programmaticAdArpdau = data.programmaticAdArpdau != null ? (data.programmaticAdArpdau as number) : undefined;
      const owArpdau = data.owArpdau != null ? (data.owArpdau as number) : undefined;

      rows.push({
        date: dateStr!, fy, eaWeek, isEstimate: estimateFYs.includes(fy),
        recpack: 0, specialEvents: 0, blackmarket: 0, crates: 0,
        vault: 0, lto: 0, baseline: 0, additionalRevenue: 0,
        mtxRevenue, adRevenue, totalRevenue,
        ...(dau !== undefined && { dau }),
        ...(installs !== undefined && { installs }),
        ...(mtxArpdau !== undefined && { mtxArpdau }),
        ...(programmaticAdArpdau !== undefined && { programmaticAdArpdau }),
        ...(owArpdau !== undefined && { owArpdau }),
      });
    }
  }

  console.debug("[EA Parser] MultiHeader: parsed", rows.length, "rows, FYs:", [...new Set(rows.map(r => r.fy))]);
  const headerRowRaw = (rawText[subHeaderIdx] as unknown[]).map((c) => String(c ?? ""));
  return {
    rows,
    debug: {
      headerRowIndex: subHeaderIdx,
      headerRowRaw: metricRowIdx >= 0
        ? (rawText[metricRowIdx] as unknown[]).map((c) => String(c ?? "")).concat(" | ", ...headerRowRaw)
        : headerRowRaw,
      dateColIdx,
      detectedCols,
      unmappedCols,
      fyColIdx: -1,
      weekColIdx,
      totalRowsParsed: rows.length,
    },
  };
}

// ── Dates sheet parser ─────────────────────────────────────────────────────────

function parseDatesSheet(ws: XLSX.WorkSheet, estimateFYs: string[]): ContentCalendarEntry[] {
  const rawText: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false });
  const rawNums: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true });
  if (rawText.length < 2) return [];

  let headerIdx = -1;
  let dateColIdx = 0;
  let labelColIdx = -1;
  let typeColIdx = -1;
  let fyColIdx = -1;
  let weekColIdx = -1;

  for (let i = 0; i < Math.min(rawText.length, 40); i++) {
    const row = rawText[i];
    let hasDate = false;
    row.forEach((cell, j) => {
      const n = normKey(cell);
      if (["date", "weekstart", "startdate", "day", "week"].includes(n)) {
        hasDate = true;
        dateColIdx = j;
      }
      if (n === "fy" || n === "fiscalyear" || /^fy\d+$/.test(n)) fyColIdx = j;
      if (["week", "weekno", "eaweek", "weeknumber", "wk"].includes(n)) weekColIdx = j;
      if (["event", "content", "label", "name", "description", "contentlabel", "eventname"].includes(n)) labelColIdx = j;
      if (["type", "eventtype", "contenttype", "category"].includes(n)) typeColIdx = j;
    });
    if (hasDate) {
      headerIdx = i;
      if (labelColIdx === -1) {
        for (let j = 0; j < row.length; j++) {
          if (j !== dateColIdx && row[j] != null && String(row[j]).trim() !== "") {
            labelColIdx = j; break;
          }
        }
      }
      break;
    }
  }

  if (headerIdx === -1) return [];

  const entries: ContentCalendarEntry[] = [];
  let eaWeekCounter = 1;
  let lastSunday = "";

  for (let i = headerIdx + 1; i < rawText.length; i++) {
    const textRow = rawText[i];
    const numRow  = rawNums[i] ?? textRow;
    const dateStr = parseDate(numRow[dateColIdx]) ?? parseDate(textRow[dateColIdx]);
    if (!dateStr) continue;

    const label = labelColIdx >= 0 ? String(textRow[labelColIdx] ?? "").trim() : "";
    if (!label) continue;

    let fy = "FY27";
    if (fyColIdx >= 0 && textRow[fyColIdx]) {
      fy = parseFYLabel(textRow[fyColIdx]) ?? fy;
    } else {
      const d = new Date(dateStr);
      const month = d.getMonth() + 1;
      const fyYear = month >= 4 ? d.getFullYear() + 1 : d.getFullYear();
      fy = `FY${String(fyYear).slice(-2)}`;
    }

    const d = new Date(dateStr + "T00:00:00");
    if (d.getDay() === 0 && dateStr !== lastSunday) {
      if (lastSunday && new Date(dateStr) > new Date(lastSunday)) eaWeekCounter++;
      lastSunday = dateStr;
    }
    const eaWeek = weekColIdx >= 0 ? (toNum(numRow[weekColIdx]) || eaWeekCounter) : eaWeekCounter;

    entries.push({
      date: dateStr, fy, eaWeek, label,
      type: typeColIdx >= 0 ? String(textRow[typeColIdx] ?? "").trim() || undefined : undefined,
    });
  }

  return entries;
}

// ── Weekly aggregation helper ──────────────────────────────────────────────────

export function aggregateByWeek(rows: CforecastRow[]): WeeklyCforecast[] {
  const weekMap = new Map<string, WeeklyCforecast>();
  const weekDayCounts = new Map<string, number>(); // for averaging ARPDAU
  const arpdauAccum = new Map<string, { mtx: number; prog: number; ow: number; mtxN: number; progN: number; owN: number }>();

  for (const row of rows) {
    const key = `${row.fy}-W${row.eaWeek}`;
    const existing = weekMap.get(key);
    if (existing) {
      existing.recpack          += row.recpack;
      existing.specialEvents    += row.specialEvents;
      existing.blackmarket      += row.blackmarket;
      existing.crates           += row.crates;
      existing.vault            += row.vault;
      existing.lto              += row.lto;
      existing.baseline         += row.baseline;
      existing.additionalRevenue+= row.additionalRevenue;
      existing.mtxRevenue       += row.mtxRevenue;
      existing.adRevenue        += row.adRevenue;
      existing.totalRevenue     += row.totalRevenue;
      if (row.dau !== undefined) existing.dau = (existing.dau ?? 0) + row.dau;
      if (row.installs !== undefined) existing.installs = (existing.installs ?? 0) + row.installs;
      weekDayCounts.set(key, (weekDayCounts.get(key) ?? 1) + 1);
    } else {
      // Find the Sunday of this week (start date)
      const d = new Date(row.date + "T00:00:00");
      const dayOfWeek = d.getDay(); // 0 = Sunday
      const sunday = new Date(d);
      sunday.setDate(d.getDate() - dayOfWeek);
      const weekStartDate = sunday.toISOString().split("T")[0];

      weekMap.set(key, {
        fy: row.fy, eaWeek: row.eaWeek, weekStartDate, isEstimate: row.isEstimate,
        recpack: row.recpack, specialEvents: row.specialEvents,
        blackmarket: row.blackmarket, crates: row.crates,
        vault: row.vault, lto: row.lto, baseline: row.baseline,
        additionalRevenue: row.additionalRevenue,
        mtxRevenue: row.mtxRevenue, adRevenue: row.adRevenue,
        totalRevenue: row.totalRevenue,
        ...(row.dau !== undefined && { dau: row.dau }),
        ...(row.installs !== undefined && { installs: row.installs }),
      });
      weekDayCounts.set(key, 1);
    }
    // Accumulate ARPDAU for averaging
    const acc = arpdauAccum.get(key) ?? { mtx: 0, prog: 0, ow: 0, mtxN: 0, progN: 0, owN: 0 };
    if (row.mtxArpdau !== undefined) { acc.mtx += row.mtxArpdau; acc.mtxN++; }
    if (row.programmaticAdArpdau !== undefined) { acc.prog += row.programmaticAdArpdau; acc.progN++; }
    if (row.owArpdau !== undefined) { acc.ow += row.owArpdau; acc.owN++; }
    arpdauAccum.set(key, acc);
  }

  // Apply averaged ARPDAU to weekly entries
  for (const [key, entry] of weekMap) {
    const acc = arpdauAccum.get(key);
    if (acc) {
      if (acc.mtxN > 0) entry.mtxArpdau = acc.mtx / acc.mtxN;
      if (acc.progN > 0) entry.programmaticAdArpdau = acc.prog / acc.progN;
      if (acc.owN > 0) entry.owArpdau = acc.ow / acc.owN;
    }
  }

  return Array.from(weekMap.values()).sort((a, b) => {
    if (a.fy !== b.fy) return a.fy.localeCompare(b.fy);
    return a.eaWeek - b.eaWeek;
  });
}

/** Aggregate Cforecast rows by FY for summary-level charts */
export function aggregateByFY(rows: CforecastRow[]): Record<string, {
  mtxRevenue: number; adRevenue: number; totalRevenue: number;
  attributions: Record<string, number>;
}> {
  const fyMap: Record<string, ReturnType<typeof aggregateByFY>[string]> = {};

  for (const row of rows) {
    if (!fyMap[row.fy]) {
      fyMap[row.fy] = {
        mtxRevenue: 0, adRevenue: 0, totalRevenue: 0,
        attributions: { recpack: 0, specialEvents: 0, blackmarket: 0, crates: 0, vault: 0, lto: 0, baseline: 0, additionalRevenue: 0 },
      };
    }
    const f = fyMap[row.fy];
    f.mtxRevenue    += row.mtxRevenue;
    f.adRevenue     += row.adRevenue;
    f.totalRevenue  += row.totalRevenue;
    f.attributions.recpack          += row.recpack;
    f.attributions.specialEvents    += row.specialEvents;
    f.attributions.blackmarket      += row.blackmarket;
    f.attributions.crates           += row.crates;
    f.attributions.vault            += row.vault;
    f.attributions.lto              += row.lto;
    f.attributions.baseline         += row.baseline;
    f.attributions.additionalRevenue+= row.additionalRevenue;
  }
  return fyMap;
}

// ── Vintage detector ───────────────────────────────────────────────────────────

export function detectVintageFromFilename(fileName: string): EstimateVintage {
  const n = fileName.toLowerCase();
  if (/july|jul/.test(n))    return "july";
  if (/oct/.test(n))          return "october";
  if (/jan/.test(n))          return "january";
  return "march"; // default
}

// ── Main public API ────────────────────────────────────────────────────────────

export interface CforecastDebugInfo {
  headerRowIndex: number;
  headerRowRaw: string[];
  dateColIdx: number;
  detectedCols: Record<string, string>; // colIdx -> detected key
  unmappedCols: Record<string, string>; // colIdx -> raw header (not matched to any key)
  fyColIdx: number;
  weekColIdx: number;
  totalRowsParsed: number;
}

export interface ParseEAWorkbookResult {
  file?: EAForecastFile;
  error?: string;
  cforecastDebug?: CforecastDebugInfo;
}

export function parseEAWorkbook(buffer: ArrayBuffer, fileName: string, vintage?: EstimateVintage): ParseEAWorkbookResult {
  try {
    const wb = XLSX.read(buffer, { type: "array", cellDates: true, cellNF: true, cellText: true });

    // Find sheets by name (case-insensitive fuzzy match)
    const findSheet = (keywords: string[]): XLSX.WorkSheet | null => {
      for (const sn of wb.SheetNames) {
        const n = normKey(sn);
        if (keywords.some((k) => n.includes(normKey(k)))) return wb.Sheets[sn];
      }
      return null;
    };

    const summaryWS   = findSheet(["summary", "highlevelsummary", "kpi", "overview", "hl"]);
    const cforecastWS = findSheet(["cforecast", "forecast", "daily", "revenue", "daywise"]);
    const datesWS     = findSheet(["dates", "calendar", "content", "events", "schedule"]);

    // Also look for multi-header estimate sheets (e.g. "FY27 Jul Est_Finance")
    const findEstFinanceSheet = (): XLSX.WorkSheet | null => {
      for (const sn of wb.SheetNames) {
        const n = normKey(sn);
        if (n.includes("estfinance") || (n.includes("est") && n.includes("finance"))) return wb.Sheets[sn];
      }
      return null;
    };

    if (!summaryWS && !cforecastWS) {
      // Try Est_Finance as last resort before erroring
      const estWS = findEstFinanceSheet();
      if (!estWS) {
        return { error: "Could not find Summary or Cforecast sheets. Make sure sheet names contain 'Summary', 'Cforecast', or 'Dates'." };
      }
    }

    // Parse Summary
    const { fyLabels, estimateFYs, rows: summaryRows } = summaryWS
      ? parseSummarySheet(summaryWS)
      : { fyLabels: [], estimateFYs: ["FY27", "FY28"], rows: [] };

    // Parse Cforecast (standard single-header format)
    const cforecastResult = cforecastWS ? parseCforecastSheet(cforecastWS, estimateFYs) : { rows: [], debug: undefined };
    let cforecastRows = cforecastResult.rows;
    let cforecastDebug = cforecastResult.debug;

    // If standard cforecast has no MTX/Ad breakdown, try multi-header Est_Finance sheet
    const hasMtxAdBreakdown = cforecastRows.some(r => r.mtxRevenue > 0 || r.adRevenue > 0);
    if (!hasMtxAdBreakdown) {
      const estWS = findEstFinanceSheet();
      if (estWS) {
        console.debug("[EA Parser] Standard cforecast has no MTX/Ad breakdown — trying Est_Finance multi-header format");
        const estResult = parseMultiHeaderCforecast(estWS, estimateFYs);
        if (estResult.rows.length > 0) {
          cforecastRows = estResult.rows;
          cforecastDebug = estResult.debug;
        }
      }
    }

    // Parse Dates
    const calendarEntries = datesWS ? parseDatesSheet(datesWS, estimateFYs) : [];

    // Build FY metadata
    const allFYs = Array.from(new Set([...fyLabels, ...cforecastRows.map((r) => r.fy)])).sort();
    const fiscalYears: EAFiscalYear[] = allFYs.map((label) => ({
      label,
      calendarYear: fyLabelToCalYear(label),
      isEstimate: estimateFYs.includes(label),
    }));

    const detectedVintage = vintage ?? detectVintageFromFilename(fileName);
    const vintageLabel = VINTAGE_LABELS[detectedVintage];

    return {
      file: {
        vintage: detectedVintage,
        vintageLabel,
        fileName,
        uploadedAt: new Date().toISOString(),
        fiscalYears,
        estimateFYs,
        summaryRows,
        cforecastRows,
        calendarEntries,
      },
      cforecastDebug: cforecastDebug,
    };
  } catch (e) {
    return { error: `Failed to parse workbook: ${e instanceof Error ? e.message : String(e)}` };
  }
}
