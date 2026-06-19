"use client";

import { useState, useMemo, useCallback } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip as RTooltip, Legend,
} from "recharts";
import {
  Download, Copy, ExternalLink, RefreshCw, AlertCircle,
  Info, CheckCircle, Clock, FileSpreadsheet, ChevronDown, ChevronUp,
} from "lucide-react";
import { useRedashActuals } from "@/hooks/useRedashActuals";
import { useAppSettings } from "@/hooks/useAppSettings";
import type { WBRFieldMap } from "@/lib/appSettings";
import {
  buildCompletedWeeks,
  applyWBRRange,
  mapRedashRow,
  calculateWoWDelta,
  formatWBRValue,
  formatDelta,
  formatWeekLabel,
  formatWeekRange,
  generateWBRCSV,
  generateWBRSummary,
  WBR_METRICS,
  WBR_RANGE_OPTIONS,
  type WBRRange,
  type WBRWeekData,
} from "@/lib/wbrUtils";

// ── Tooltip ───────────────────────────────────────────────────────────────────

function Tooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <Info
        style={{ width: 11, height: 11, color: "var(--text-3)", cursor: "help", flexShrink: 0 }}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      />
      {show && (
        <span style={{
          position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)",
          background: "var(--surface-3)", border: "1px solid var(--border)", borderRadius: 6,
          padding: "6px 10px", fontSize: "11px", color: "var(--text-2)", whiteSpace: "pre-wrap",
          width: 240, zIndex: 100, boxShadow: "0 4px 16px rgba(0,0,0,0.3)", lineHeight: 1.5,
          pointerEvents: "none",
        }}>
          {text}
        </span>
      )}
    </span>
  );
}

// ── Delta badge ───────────────────────────────────────────────────────────────

function DeltaBadge({ delta }: { delta: number }) {
  const positive = delta >= 0;
  const color = positive ? "#4ade80" : "#f87171";
  const bg    = positive ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)";
  return (
    <span style={{
      display: "inline-block", padding: "2px 7px", borderRadius: 4,
      background: bg, color, fontSize: "11px", fontWeight: 600, fontVariantNumeric: "tabular-nums",
    }}>
      {formatDelta(delta)}
    </span>
  );
}

// ── Column Debug Panel ────────────────────────────────────────────────────────

const AUTO_CANDIDATES: Record<string, string[]> = {
  installs:      ["installs", "new_installs", "daily_installs", "install"],
  dau:           ["dau", "daily_active_users", "active_users", "DAU"],
  gross_revenue: ["gross_revenue", "daily_gross_revenue", "daily_revenue", "revenue", "total_revenue"],
};

function ColumnDebugPanel({ columns, fieldMap }: { columns: string[]; fieldMap: WBRFieldMap }) {
  const matchStatus = (key: keyof WBRFieldMap) => {
    const override = fieldMap[key]?.trim();
    if (override) return columns.includes(override) ? "override-match" : "override-miss";
    const auto = AUTO_CANDIDATES[key] ?? [];
    return columns.some(c => auto.some(a => a.toLowerCase() === c.toLowerCase())) ? "auto-match" : "no-match";
  };

  const STATUS_COLOR: Record<string, string> = {
    "override-match": "#34d399",
    "auto-match":     "#34d399",
    "override-miss":  "#f87171",
    "no-match":       "#f87171",
  };
  const STATUS_LABEL: Record<string, string> = {
    "override-match": "✓ matched (override)",
    "auto-match":     "✓ matched (auto)",
    "override-miss":  "✗ override not found",
    "no-match":       "✗ no match — update in Settings",
  };

  return (
    <div style={{ padding: "14px 16px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", fontSize: "12px" }}>
      <p style={{ fontWeight: 700, color: "var(--text-2)", marginBottom: 10, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.07em" }}>
        Redash Column Debug
      </p>
      <p style={{ color: "var(--text-3)", marginBottom: 8, fontSize: "11px" }}>
        Columns returned by Redash ({columns.length}):
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 12 }}>
        {columns.map(c => (
          <code key={c} style={{ padding: "2px 6px", borderRadius: 4, background: "var(--surface-3)", border: "1px solid var(--border)", color: "var(--text-2)", fontSize: "11px" }}>{c}</code>
        ))}
        {columns.length === 0 && <span style={{ color: "var(--text-3)" }}>No columns — Redash may not be connected</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {(["installs", "dau", "gross_revenue"] as const).map(key => {
          const st = matchStatus(key);
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <code style={{ fontSize: "11px", color: "var(--text-3)", width: 120 }}>{key}</code>
              <span style={{ fontSize: "11px", color: STATUS_COLOR[st], fontWeight: 600 }}>{STATUS_LABEL[st]}</span>
              {fieldMap[key] && <code style={{ fontSize: "10px", color: "var(--text-3)" }}>(override: &ldquo;{fieldMap[key]}&rdquo;)</code>}
            </div>
          );
        })}
      </div>
      <p style={{ color: "var(--text-3)", marginTop: 10, fontSize: "11px" }}>
        Go to <strong style={{ color: "var(--text-2)" }}>Settings → Business Review</strong> to set exact column names.
      </p>
    </div>
  );
}

// ── WBR Trend Charts ──────────────────────────────────────────────────────────

const CHART_COLORS = {
  installs:     "#60a5fa", // blue
  dau:          "#a78bfa", // purple
  grossRevenue: "#34d399", // green
  arpu:         "#f59e0b", // amber
};

/** Build chart series: weekly value + 4-week (28-day) rolling average */
function buildChartData(weeks: WBRWeekData[]) {
  type NumKey = "installs" | "dau" | "grossRevenue" | "arpu";
  return weeks.map((w, i) => {
    const window = weeks.slice(Math.max(0, i - 3), i + 1); // up to 4 weeks
    const avg = (key: NumKey) =>
      window.reduce((s, wk) => s + wk[key], 0) / window.length;

    return {
      week:           formatWeekLabel(w.weekStart),
      installs:       w.installs,
      dau:            w.dau,
      grossRevenue:   w.grossRevenue,
      arpu:           w.arpu,
      installs_avg:   avg("installs"),
      dau_avg:        avg("dau"),
      grossRevenue_avg: avg("grossRevenue"),
      arpu_avg:       avg("arpu"),
    };
  });
}

interface ChartPanelProps {
  title: string;
  dataKey: "installs" | "dau" | "grossRevenue" | "arpu";
  data: ReturnType<typeof buildChartData>;
  isCurrency: boolean;
  isArpu?: boolean;
}

function ChartPanel({ title, dataKey, data, isCurrency, isArpu }: ChartPanelProps) {
  const avgKey = `${dataKey}_avg`;
  const color  = CHART_COLORS[dataKey];

  const formatY = (v: number) => {
    if (isArpu)       return "$" + v.toFixed(4);
    if (isCurrency)   return "$" + (v >= 1000 ? (v / 1000).toFixed(1) + "K" : v.toFixed(0));
    if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + "M";
    if (v >= 1000)    return (v / 1000).toFixed(0) + "K";
    return v.toFixed(0);
  };

  const formatTip = (v: number) => {
    if (isArpu)     return "$" + v.toFixed(4);
    if (isCurrency) return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return Math.round(v).toLocaleString("en-US");
  };

  return (
    <div style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: "16px 20px", flex: "1 1 calc(50% - 8px)", minWidth: 280 }}>
      <p style={{ margin: "0 0 12px", fontSize: "12px", fontWeight: 600, color: "var(--text-2)" }}>{title}</p>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="week" tick={{ fontSize: 10, fill: "var(--text-3)" }} tickLine={false} axisLine={false} />
          <YAxis tickFormatter={formatY} tick={{ fontSize: 10, fill: "var(--text-3)" }} tickLine={false} axisLine={false} width={52} />
          <RTooltip
            contentStyle={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--text-2)", fontWeight: 600, marginBottom: 4 }}
            formatter={(value: number, name: string) => [
              formatTip(value),
              name === dataKey ? "Weekly" : "28-day avg",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "var(--text-3)" }}
            formatter={(value) => value === dataKey ? "Weekly" : "28-day avg"}
          />
          <Line
            type="monotone" dataKey={dataKey}
            stroke={color} strokeWidth={2}
            dot={{ r: 3, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone" dataKey={avgKey}
            stroke={color} strokeWidth={1.5} strokeDasharray="5 3"
            dot={false} opacity={0.55}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function WBRTrendCharts({ weeks }: { weeks: WBRWeekData[] }) {
  if (weeks.length < 2) return null;
  const chartData = buildChartData(weeks);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, color: "var(--text-2)" }}>
        Weekly Trend — solid line = weekly value · dashed = 28-day rolling avg
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        <ChartPanel title="Daily Installs"          dataKey="installs"     data={chartData} isCurrency={false} />
        <ChartPanel title="Average DAU"             dataKey="dau"          data={chartData} isCurrency={false} />
        <ChartPanel title="Daily Gross Revenue"     dataKey="grossRevenue" data={chartData} isCurrency={true}  />
        <ChartPanel title="ARPU"                    dataKey="arpu"         data={chartData} isCurrency={true}  isArpu />
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function WeeklyBusinessReview() {
  const [range, setRange]           = useState<WBRRange>("last_7");
  const [copied, setCopied]         = useState(false);
  const [gSheetStatus, setGSheetStatus] = useState<"idle"|"loading"|"ok"|"error">("idle");
  const [gSheetMsg, setGSheetMsg]   = useState("");
  const [showDebug, setShowDebug]   = useState(false);

  const { settings } = useAppSettings();
  const fieldMap = settings.wbrFieldMap;
  const gsConfig = settings.googleSheets;

  // Compute start date to pass to the API based on selected range.
  // Add 2 extra weeks as buffer so the server always returns enough data.
  const fetchStartDate = useMemo((): string => {
    const weeksMap: Record<WBRRange, number> = {
      last_2:  4,
      last_7:  9,
      last_14: 16,
      last_28: 30,
      last_52: 54,
      ytd:     54,  // YTD at most ~52 weeks
    };
    const weeksNeeded = weeksMap[range] ?? 9;
    const d = new Date();
    d.setDate(d.getDate() - weeksNeeded * 7);
    return d.toISOString().slice(0, 10);
  }, [range]);

  const { data, loading, refreshing, error, refresh } = useRedashActuals(undefined, fetchStartDate);

  // Build completed weeks using configured field map
  const allWeeks = useMemo<WBRWeekData[]>(() => {
    if (!data?.rows?.length) return [];
    const daily = data.rows.map(r => mapRedashRow(r, fieldMap));
    return buildCompletedWeeks(daily);
  }, [data, fieldMap]);

  const weeks = useMemo(() => applyWBRRange(allWeeks, range), [allWeeks, range]);

  // Detect incomplete latest week (latest raw date is before Saturday)
  const latestIncomplete = useMemo(() => {
    if (!data?.rows?.length || !allWeeks.length) return false;
    const latestRow  = [...data.rows].sort((a, b) => b.date.localeCompare(a.date))[0];
    const latestDate = new Date(latestRow.date + "T00:00:00Z");
    return latestDate.getUTCDay() !== 6; // 6 = Saturday
  }, [data, allWeeks]);

  // Check if all installs are zero (field mapping issue)
  const allInstallsZero = useMemo(() => {
    return allWeeks.length > 0 && allWeeks.every(w => w.installs === 0);
  }, [allWeeks]);

  // Export: copy summary
  const copySummary = useCallback(() => {
    const text = generateWBRSummary(allWeeks);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [allWeeks]);

  // Export: CSV download
  const downloadCSV = useCallback(() => {
    const csv  = generateWBRCSV(weeks);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `wbr_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [weeks]);

  // Export: Google Sheets
  const handleGSheets = useCallback(async () => {
    if (!gsConfig.enabled || !gsConfig.spreadsheetId || !gsConfig.serviceAccountEmail || !gsConfig.serviceAccountKey) {
      // Fallback to CSV download and show setup note
      downloadCSV();
      setGSheetMsg("Google Sheets not configured — exported as CSV instead. Configure in Settings → Business Review.");
      setGSheetStatus("error");
      setTimeout(() => setGSheetStatus("idle"), 6000);
      return;
    }
    setGSheetStatus("loading");
    setGSheetMsg("");
    try {
      const res = await fetch("/api/sheets/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadsheetId:       gsConfig.spreadsheetId,
          sheetName:           gsConfig.sheetName || "WBR",
          dataRange:           gsConfig.dataRange   || "B3",
          summaryCell:         gsConfig.summaryCell || "E1",
          weeks: weeks.map(w => ({
            weekStart:    w.weekStart,
            weekEnd:      w.weekEnd,
            installs:     w.installs,
            dau:          w.dau,
            grossRevenue: w.grossRevenue,
            arpu:         w.arpu,
          })),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setGSheetStatus("ok");
        setGSheetMsg("Exported to Google Sheets ✓");
      } else {
        setGSheetStatus("error");
        setGSheetMsg(json.error ?? "Export failed");
      }
    } catch (e) {
      setGSheetStatus("error");
      setGSheetMsg(String(e));
    }
    setTimeout(() => setGSheetStatus("idle"), 6000);
  }, [gsConfig, weeks, downloadCSV]);

  // Latest date available in Redash (used for freshness banner)
  const latestRedashDate = useMemo(() => {
    if (!data?.rows?.length) return null;
    return [...data.rows].sort((a, b) => b.date.localeCompare(a.date))[0].date;
  }, [data]);

  // How many minutes ago was data fetched
  const fetchedAgoLabel = useMemo(() => {
    if (!data?.fetchedAt) return null;
    const mins = Math.round((Date.now() - new Date(data.fetchedAt).getTime()) / 60000);
    if (mins < 1)  return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    return `${hrs}h ago`;
  }, [data]);

  // ── Render states ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "48px 0", justifyContent: "center", color: "var(--text-3)" }}>
        <RefreshCw style={{ width: 16, height: 16, animation: "spin 1s linear infinite", color: "var(--accent)" }} />
        <span style={{ fontSize: "13px" }}>Loading Redash data…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "24px", borderRadius: 10, background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", display: "flex", gap: 12, alignItems: "flex-start" }}>
        <AlertCircle style={{ width: 16, height: 16, color: "#f87171", flexShrink: 0, marginTop: 2 }} />
        <div>
          <p style={{ fontSize: "13px", fontWeight: 600, color: "#f87171", marginBottom: 4 }}>
            WBR data is unavailable because Redash data could not be loaded.
          </p>
          <p style={{ fontSize: "12px", color: "var(--text-3)", marginBottom: 12 }}>{error}</p>
          <button onClick={refresh}
            style={{ padding: "6px 14px", borderRadius: 6, background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", fontSize: "12px", cursor: "pointer" }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data || !allWeeks.length) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ padding: "24px", borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)", textAlign: "center" }}>
          <Clock style={{ width: 28, height: 28, color: "var(--text-3)", margin: "0 auto 10px" }} />
          <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-2)", marginBottom: 4 }}>No completed EA weeks found</p>
          <p style={{ fontSize: "12px", color: "var(--text-3)" }}>
            A week is complete only when all 7 days (Sunday–Saturday) are present in Redash data.
          </p>
        </div>
        {data && <ColumnDebugPanel columns={data.columns} fieldMap={fieldMap} />}
      </div>
    );
  }

  // ── Table ──────────────────────────────────────────────────────────────────

  const showDelta = weeks.length >= 2;
  const lastTwo  = weeks.slice(-2) as [WBRWeekData, WBRWeekData] | WBRWeekData[];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Header row: title + filter + export */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div>
          <p style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-1)" }}>Week on Week</p>
          <p style={{ fontSize: "12px", color: "var(--text-3)", marginTop: 2 }}>
            EA week = Sunday–Saturday · Only fully completed weeks are shown
          </p>
          {/* Data freshness */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
            {latestRedashDate && (
              <span style={{ fontSize: "11px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399", display: "inline-block" }} />
                Redash latest: <strong style={{ color: "var(--text-2)" }}>{latestRedashDate}</strong>
              </span>
            )}
            {fetchedAgoLabel && (
              <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                · fetched {fetchedAgoLabel}
                {data?.stale && <span style={{ color: "#f59e0b", marginLeft: 4 }}>(stale)</span>}
                {data?.cached && !data?.stale && <span style={{ marginLeft: 4 }}>(cached)</span>}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {/* Range filter */}
          <select
            value={range}
            onChange={e => setRange(e.target.value as WBRRange)}
            style={{
              background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6,
              padding: "5px 10px", fontSize: "12px", color: "var(--text-1)", cursor: "pointer",
            }}
          >
            {WBR_RANGE_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <button onClick={refresh} title="Refresh data"
            style={{ padding: "5px 8px", borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: "11px", color: "var(--text-2)" }}>
            <RefreshCw style={{ width: 12, height: 12, animation: refreshing ? "spin 1s linear infinite" : "none" }} />
          </button>

          <button onClick={copySummary}
            style={{ padding: "5px 10px", borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, fontSize: "11px", color: "var(--text-2)" }}>
            {copied
              ? <><CheckCircle style={{ width: 12, height: 12, color: "#4ade80" }} /> Copied!</>
              : <><Copy style={{ width: 12, height: 12 }} /> Copy WBR Summary</>
            }
          </button>

          <button onClick={downloadCSV}
            style={{ padding: "5px 10px", borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, fontSize: "11px", color: "var(--text-2)" }}>
            <Download style={{ width: 12, height: 12 }} /> Export CSV
          </button>

          <button onClick={handleGSheets} disabled={gSheetStatus === "loading"}
            style={{ padding: "5px 10px", borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)", cursor: gSheetStatus === "loading" ? "default" : "pointer", display: "flex", alignItems: "center", gap: 5, fontSize: "11px", color: gSheetStatus === "ok" ? "#34a853" : "var(--text-2)", opacity: gSheetStatus === "loading" ? 0.6 : 1 }}>
            {gSheetStatus === "loading"
              ? <><RefreshCw style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> Exporting…</>
              : gSheetStatus === "ok"
                ? <><CheckCircle style={{ width: 12, height: 12, color: "#34a853" }} /> Exported!</>
                : <><FileSpreadsheet style={{ width: 12, height: 12, color: "#34a853" }} /> Export to Google Sheets</>
            }
          </button>

          {/* Debug toggle */}
          <button onClick={() => setShowDebug(v => !v)} title="Show column debug"
            style={{ padding: "5px 8px", borderRadius: 6, background: showDebug ? "rgba(91,92,246,0.15)" : "var(--surface-2)", border: `1px solid ${showDebug ? "var(--accent)" : "var(--border)"}`, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: "11px", color: showDebug ? "var(--accent)" : "var(--text-3)" }}>
            {showDebug ? <ChevronUp style={{ width: 11, height: 11 }} /> : <ChevronDown style={{ width: 11, height: 11 }} />} Debug
          </button>
        </div>
      </div>

      {/* Google Sheets status */}
      {(gSheetStatus === "error" || gSheetStatus === "ok") && gSheetMsg && (
        <div style={{ padding: "10px 14px", borderRadius: 8, background: gSheetStatus === "ok" ? "rgba(52,168,83,0.08)" : "rgba(239,68,68,0.07)", border: `1px solid ${gSheetStatus === "ok" ? "rgba(52,168,83,0.2)" : "rgba(239,68,68,0.2)"}`, fontSize: "12px", color: gSheetStatus === "ok" ? "#34a853" : "#f87171", display: "flex", gap: 8, alignItems: "center" }}>
          {gSheetStatus === "ok" ? <CheckCircle style={{ width: 13, height: 13, flexShrink: 0 }} /> : <ExternalLink style={{ width: 13, height: 13, flexShrink: 0 }} />}
          {gSheetMsg}
        </div>
      )}

      {/* Incomplete week / data lag notice */}
      {latestIncomplete && (() => {
        // Work out what the most recent partial week's range is
        const latestRow = latestRedashDate ?? "";
        const latestD   = latestRow ? new Date(latestRow + "T00:00:00Z") : null;
        const dayName   = latestD ? ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][latestD.getUTCDay()] : "";
        const isSatMissing = latestD && latestD.getUTCDay() !== 6;
        return (
          <div style={{ padding: "10px 14px", borderRadius: 8, background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)", fontSize: "12px", color: "#f59e0b", display: "flex", gap: 8, alignItems: "flex-start" }}>
            <AlertCircle style={{ width: 13, height: 13, flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Latest week is incomplete — excluded from table.</strong>
              {isSatMissing && latestRow && (
                <span style={{ color: "var(--text-3)", marginLeft: 6 }}>
                  Redash data ends on <strong style={{ color: "#f59e0b" }}>{latestRow} ({dayName})</strong>.
                  Saturday data is still pending — this week will appear once all 7 days land.
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Zero installs warning */}
      {allInstallsZero && (
        <div style={{ padding: "10px 14px", borderRadius: 8, background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)", fontSize: "12px", color: "#f59e0b" }}>
          <strong>⚠ Daily Installs shows 0</strong> — the column name in your Redash query doesn&apos;t match the auto-detection list.
          Click <strong>Debug</strong> above to see available column names, then set the correct name in{" "}
          <strong>Settings → Business Review → Field Mapping</strong>.
        </div>
      )}

      {/* Debug panel */}
      {showDebug && data && <ColumnDebugPanel columns={data.columns} fieldMap={fieldMap} />}

      {/* WBR Table */}
      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid var(--border)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
          <thead>
            <tr style={{ background: "var(--surface-2)" }}>
              <th style={{ padding: "10px 16px", textAlign: "left", fontWeight: 600, color: "var(--text-2)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap", minWidth: 180 }}>
                Metric
              </th>
              {weeks.map(w => (
                <th key={w.weekStart} style={{ padding: "10px 16px", textAlign: "right", fontWeight: 600, color: "var(--text-2)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap", minWidth: 130 }}>
                  <div>{formatWeekLabel(w.weekStart)}</div>
                  <div style={{ fontSize: "10px", fontWeight: 400, color: "var(--text-3)", marginTop: 2 }}>
                    {formatWeekRange(w.weekStart, w.weekEnd)}
                  </div>
                </th>
              ))}
              {showDelta && (
                <th style={{ padding: "10px 16px", textAlign: "right", fontWeight: 600, color: "var(--text-2)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap", minWidth: 100 }}>
                  <div>Delta</div>
                  {weeks.length === 2
                    ? null
                    : <div style={{ fontSize: "10px", fontWeight: 400, color: "var(--text-3)", marginTop: 2 }}>Last 2 wks</div>
                  }
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {WBR_METRICS.map((m, rowIdx) => {
              const prevVal = showDelta ? (lastTwo as WBRWeekData[])[lastTwo.length - 2][m.key] : 0;
              const currVal = showDelta ? (lastTwo as WBRWeekData[])[lastTwo.length - 1][m.key] : 0;
              const delta   = showDelta ? calculateWoWDelta(prevVal, currVal) : 0;

              return (
                <tr key={m.key} style={{ background: rowIdx % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)" }}>
                  <td style={{ padding: "11px 16px", color: "var(--text-1)", fontWeight: 500, borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {m.label}
                      <Tooltip text={m.tooltip} />
                    </div>
                  </td>
                  {weeks.map(w => (
                    <td key={w.weekStart} style={{ padding: "11px 16px", textAlign: "right", color: "var(--text-2)", borderBottom: "1px solid var(--border)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                      {formatWBRValue(m.key, w[m.key])}
                    </td>
                  ))}
                  {showDelta && (
                    <td style={{ padding: "11px 16px", textAlign: "right", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>
                      <DeltaBadge delta={delta} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer: data source + count */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <p style={{ fontSize: "11px", color: "var(--text-3)" }}>
          Showing {weeks.length} of {allWeeks.length} completed EA week{allWeeks.length !== 1 ? "s" : ""} · Source: Redash
          {data.fetchedAt && <> · Fetched {new Date(data.fetchedAt).toLocaleTimeString()}</>}
        </p>
        {showDelta && weeks.length >= 2 && (
          <p style={{ fontSize: "11px", color: "var(--text-3)" }}>
            Delta = {formatWeekLabel(weeks[weeks.length - 2].weekStart)} vs {formatWeekLabel(weeks[weeks.length - 1].weekStart)}
          </p>
        )}
      </div>

      {/* Trend charts */}
      <WBRTrendCharts weeks={weeks} />
    </div>
  );
}
