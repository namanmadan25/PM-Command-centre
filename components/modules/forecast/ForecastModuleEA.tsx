"use client";

import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { parseEAWorkbook, aggregateByWeek, aggregateByFY, detectVintageFromFilename, CforecastDebugInfo } from "@/lib/services/forecast-ea";
import {
  EAForecastFile, VintageStore, EstimateVintage, VINTAGE_LABELS,
  REVENUE_ATTRIBUTION_KEYS, REVENUE_ATTRIBUTION_LABELS, REVENUE_ATTRIBUTION_COLORS,
  ContentCalendarEntry,
} from "@/lib/types";
import { formatCurrency, formatNumber } from "@/lib/utils";
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertCircle, RefreshCw,
  TrendingUp, Calendar, BarChart2, Table2,
  Info, X, Clock,
} from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, Cell, PieChart, Pie, CartesianGrid, ReferenceLine,
} from "recharts";
import { useRedashActuals } from "@/hooks/useRedashActuals";

// ── Constants & styles ─────────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 10,
};

const LABEL: React.CSSProperties = {
  fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--text-3)",
};

const ACCENT_FYS = ["FY27", "FY28"]; // plan years — shown differently

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtVal(v: number | null, unit: "currency" | "number" | "percent"): string {
  if (v == null) return "—";
  if (unit === "currency") return formatCurrency(v);
  if (unit === "percent")  return `${v.toFixed(1)}%`;
  return formatNumber(v);
}

function fmtRevK(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000)     return `$${(v / 1_000).toFixed(2)}K`;
  return `$${v.toFixed(2)}`;
}

function varianceColor(pct: number | null): string {
  if (pct == null) return "var(--text-3)";
  if (pct > 2)  return "var(--green-text)";
  if (pct < -2) return "var(--red-text)";
  return "var(--amber-text)";
}

function yoyDelta(curr: number | null, prev: number | null): number | null {
  if (!curr || !prev) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

// ── Custom Tooltip for charts ──────────────────────────────────────────────────
function ChartTip({ active, payload, label }: Record<string, unknown>) {
  if (!active || !Array.isArray(payload) || !payload.length) return null;
  return (
    <div style={{
      background: "var(--surface-2)", border: "1px solid var(--border)",
      borderRadius: 8, padding: "8px 12px", fontSize: "11px",
    }}>
      <p style={{ color: "var(--text-3)", marginBottom: 4, fontWeight: 600 }}>{String(label)}</p>
      {payload.map((p: Record<string, unknown>, i: number) => (
        <p key={i} style={{ color: String(p.color ?? "var(--text-1)") }}>
          {String(p.name)}: {typeof p.value === "number" ? fmtRevK(p.value) : String(p.value)}
        </p>
      ))}
    </div>
  );
}

// ── Upload Zone ────────────────────────────────────────────────────────────────
function UploadZone({ onFile, compact = false }: { onFile: (f: File) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(xlsx|xls)$/i)) return;
    onFile(f);
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
      style={{
        border: `1.5px dashed ${dragging ? "var(--accent)" : "var(--border-strong)"}`,
        borderRadius: 10,
        background: dragging ? "rgba(91,92,246,0.05)" : "var(--surface-1)",
        padding: compact ? "18px 20px" : "36px 24px",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
        cursor: "pointer", transition: "all 120ms",
      }}
    >
      <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Upload style={{ width: 16, height: 16, color: "var(--text-3)" }} />
      </div>
      {!compact && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-1)" }}>Drop estimate workbook</p>
          <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>
            .xlsx — Summary, Cforecast, Dates sheets
          </p>
        </div>
      )}
      {compact && <p style={{ fontSize: "11px", color: "var(--text-2)", fontWeight: 500 }}>Upload estimate</p>}
      <input ref={inputRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
    </div>
  );
}

// ── Vintage Badge ──────────────────────────────────────────────────────────────
function VintageBadge({ vintage, active, hasData, onClick }: {
  vintage: EstimateVintage; active: boolean; hasData: boolean; onClick: () => void;
}) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 12px", borderRadius: 20, fontSize: "11px", fontWeight: 600, cursor: "pointer",
      border: `1px solid ${active ? "var(--accent)" : hasData ? "var(--border-strong)" : "var(--border)"}`,
      background: active ? "rgba(91,92,246,0.12)" : "transparent",
      color: active ? "var(--accent)" : hasData ? "var(--text-2)" : "var(--text-3)",
      transition: "all 120ms",
    }}>
      {VINTAGE_LABELS[vintage]}
      {hasData && <span style={{ marginLeft: 5, width: 5, height: 5, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />}
    </button>
  );
}

// ── Summary Tab ────────────────────────────────────────────────────────────────
function SummaryTab({ file }: { file: EAForecastFile }) {
  const fyYears = file.fiscalYears.map((f) => f.label);

  // Build chart data for a few key metrics
  const revenueRows = file.summaryRows.filter((r) =>
    /revenue|rev/i.test(r.metricLabel) && !/cost|opex/i.test(r.metricLabel)
  ).slice(0, 3);
  const dauRow = file.summaryRows.find((r) => /dau|daily.active/i.test(r.metricLabel));

  const chartData = fyYears.map((fy) => {
    const row: Record<string, string | number> = { fy };
    revenueRows.forEach((r) => { row[r.metricLabel] = r.values[fy] ?? 0; });
    return row;
  });

  const revColors = ["#5B5CF6", "#22C55E", "#F59E0B"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Fiscal year header strip */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {file.fiscalYears.map((fy) => (
          <div key={fy.label} style={{
            ...CARD, padding: "8px 14px", display: "flex", flexDirection: "column", gap: 2, minWidth: 80,
            background: fy.isEstimate ? "rgba(91,92,246,0.06)" : "var(--surface-1)",
            borderColor: fy.isEstimate ? "rgba(91,92,246,0.2)" : "var(--border)",
          }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: fy.isEstimate ? "var(--accent)" : "var(--text-2)" }}>
              {fy.label}
            </span>
            <span style={{ fontSize: "9px", color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {fy.isEstimate ? "Estimate" : "Actual"}
            </span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginLeft: 8 }}>
          <Info style={{ width: 12, height: 12, color: "var(--text-3)" }} />
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
            Purple = Plan ({file.vintageLabel}) · Grey = Actuals
          </span>
        </div>
      </div>

      {/* Revenue trend chart */}
      {revenueRows.length > 0 && (
        <div style={{ ...CARD, padding: 20 }}>
          <p style={LABEL}>Revenue Trends (FY)</p>
          <div style={{ height: 220, marginTop: 14 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barCategoryGap="30%">
                <XAxis dataKey="fy" tick={{ fill: "var(--text-3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={fmtRevK} tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} width={55} />
                <Tooltip content={<ChartTip />} />
                <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: "11px", color: "var(--text-2)", paddingTop: 8 }} />
                {revenueRows.map((r, i) => (
                  <Bar key={r.metricLabel} dataKey={r.metricLabel} fill={revColors[i % revColors.length]} radius={[3, 3, 0, 0]}>
                    {chartData.map((entry, idx) => {
                      const fy = file.fiscalYears[idx];
                      return (
                        <Cell key={idx} fill={revColors[i % revColors.length]} opacity={fy?.isEstimate ? 0.6 : 1} />
                      );
                    })}
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Metrics table */}
      <div style={{ ...CARD, padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <p style={LABEL}>All Metrics — Year over Year</p>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ background: "var(--surface-2)" }}>
                <th style={{ padding: "8px 16px", textAlign: "left", color: "var(--text-3)", fontWeight: 600, fontSize: "10px", letterSpacing: "0.07em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                  Metric
                </th>
                {fyYears.map((fy) => {
                  const meta = file.fiscalYears.find((f) => f.label === fy);
                  return (
                    <th key={fy} style={{
                      padding: "8px 14px", textAlign: "right", fontWeight: 700, fontSize: "11px",
                      color: meta?.isEstimate ? "var(--accent)" : "var(--text-2)", whiteSpace: "nowrap",
                    }}>
                      {fy}{meta?.isEstimate ? " E" : ""}
                    </th>
                  );
                })}
                <th style={{ padding: "8px 14px", textAlign: "right", color: "var(--text-3)", fontWeight: 600, fontSize: "10px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  YoY Δ
                </th>
              </tr>
            </thead>
            <tbody>
              {file.summaryRows.map((row, i) => {
                const vals = fyYears.map((fy) => row.values[fy] ?? null);
                const lastTwo = vals.filter((v) => v != null).slice(-2);
                const delta = yoyDelta(lastTwo[1], lastTwo[0]);
                return (
                  <tr key={i} style={{ borderTop: "1px solid var(--border)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "9px 16px", color: "var(--text-1)", fontWeight: 500, whiteSpace: "nowrap" }}>
                      {row.metricLabel}
                    </td>
                    {fyYears.map((fy) => {
                      const meta = file.fiscalYears.find((f) => f.label === fy);
                      return (
                        <td key={fy} style={{
                          padding: "9px 14px", textAlign: "right",
                          color: meta?.isEstimate ? "var(--accent)" : "var(--text-2)",
                          fontWeight: meta?.isEstimate ? 600 : 400, fontVariantNumeric: "tabular-nums",
                        }}>
                          {fmtVal(row.values[fy] ?? null, row.unit)}
                        </td>
                      );
                    })}
                    <td style={{ padding: "9px 14px", textAlign: "right" }}>
                      {delta != null ? (
                        <span style={{ color: varianceColor(delta), fontWeight: 600, fontSize: "11px" }}>
                          {delta > 0 ? "+" : ""}{delta.toFixed(1)}%
                        </span>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Revenue Breakdown Tab ──────────────────────────────────────────────────────
function RevenueTab({ file }: { file: EAForecastFile }) {
  const [view, setView] = useState<"weekly" | "fy">("weekly");
  const [selectedFY, setSelectedFY] = useState<string>(() => {
    // Default to FY27 if present, otherwise the last FY
    const fy27 = file.fiscalYears.find((f) => f.label === "FY27");
    return fy27?.label ?? file.fiscalYears[file.fiscalYears.length - 1]?.label ?? "FY27";
  });

  const weeks = aggregateByWeek(file.cforecastRows);
  const fyTotals = aggregateByFY(file.cforecastRows);
  const fyList = Object.keys(fyTotals).sort();

  // Weekly chart data for selected FY (sample every 4 weeks to keep it readable)
  const weeklyData = weeks
    .filter((w) => w.fy === selectedFY)
    .filter((_, i) => i % 2 === 0) // every other week for readability
    .map((w) => ({
      label: `W${w.eaWeek}`,
      recpack: Math.round(w.recpack),
      specialEvents: Math.round(w.specialEvents),
      blackmarket: Math.round(w.blackmarket),
      crates: Math.round(w.crates),
      vault: Math.round(w.vault),
      lto: Math.round(w.lto),
      baseline: Math.round(w.baseline),
      additionalRevenue: Math.round(w.additionalRevenue),
      adRevenue: Math.round(w.adRevenue),
    }));

  // FY-level chart data
  const fyChartData = fyList.map((fy) => {
    const t = fyTotals[fy];
    return {
      label: fy,
      ...Object.fromEntries(
        REVENUE_ATTRIBUTION_KEYS.map((k) => [k, Math.round(t.attributions[k] ?? 0)])
      ),
      adRevenue: Math.round(t.adRevenue),
    };
  });

  // Donut data for MTX split (selected FY)
  const fyData = fyTotals[selectedFY];
  const donutData = fyData
    ? REVENUE_ATTRIBUTION_KEYS.map((k) => ({
        name: REVENUE_ATTRIBUTION_LABELS[k],
        value: Math.round(fyData.attributions[k] ?? 0),
        color: REVENUE_ATTRIBUTION_COLORS[k],
      })).filter((d) => d.value > 0)
    : [];

  const totalMTX = fyData?.mtxRevenue ?? 0;
  const totalAd = fyData?.adRevenue ?? 0;
  const totalRev = fyData?.totalRevenue ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 4, background: "var(--surface-2)", borderRadius: 8, border: "1px solid var(--border)", padding: 2 }}>
          {(["weekly", "fy"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} style={{
              padding: "5px 12px", borderRadius: 6, fontSize: "12px", fontWeight: 500, cursor: "pointer",
              border: "none", background: view === v ? "var(--surface-1)" : "transparent",
              color: view === v ? "var(--text-1)" : "var(--text-3)",
              boxShadow: view === v ? "0 1px 3px rgba(0,0,0,0.3)" : "none",
            }}>
              {v === "weekly" ? "Weekly" : "By FY"}
            </button>
          ))}
        </div>

        {view === "weekly" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {fyList.map((fy) => {
              const meta = file.fiscalYears.find((f) => f.label === fy);
              return (
                <button key={fy} onClick={() => setSelectedFY(fy)} style={{
                  padding: "4px 10px", borderRadius: 6, fontSize: "11px", fontWeight: 600, cursor: "pointer",
                  border: `1px solid ${selectedFY === fy ? "var(--accent)" : "var(--border)"}`,
                  background: selectedFY === fy ? "rgba(91,92,246,0.1)" : "transparent",
                  color: selectedFY === fy ? "var(--accent)" : meta?.isEstimate ? "var(--text-3)" : "var(--text-2)",
                }}>
                  {fy}{meta?.isEstimate ? " ✦" : ""}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* KPI summary cards for selected FY */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {[
          { label: "Total Revenue", value: fmtRevK(totalRev), sub: "MTX + Ad" },
          { label: "MTX Revenue", value: fmtRevK(totalMTX), sub: `${totalRev ? ((totalMTX / totalRev) * 100).toFixed(0) : 0}% of total` },
          { label: "Ad Revenue", value: fmtRevK(totalAd), sub: `${totalRev ? ((totalAd / totalRev) * 100).toFixed(0) : 0}% of total` },
        ].map((c) => (
          <div key={c.label} style={{ ...CARD, padding: "14px 16px" }}>
            <p style={LABEL}>{c.label}</p>
            <p style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-1)", marginTop: 4 }}>{c.value}</p>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Stacked bar chart */}
      <div style={{ ...CARD, padding: 20 }}>
        <p style={LABEL}>
          {view === "weekly" ? `Revenue Attribution — Weekly (${selectedFY})` : "Revenue Attribution — By Fiscal Year"}
        </p>
        <div style={{ height: 280, marginTop: 14 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={view === "weekly" ? weeklyData : fyChartData} barCategoryGap="25%">
              <XAxis dataKey="label" tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={fmtRevK} tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
              <Tooltip content={<ChartTip />} />
              <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: "10px", color: "var(--text-2)", paddingTop: 8 }} />
              {REVENUE_ATTRIBUTION_KEYS.map((k) => (
                <Bar key={k} dataKey={k} name={REVENUE_ATTRIBUTION_LABELS[k]} stackId="mtx" fill={REVENUE_ATTRIBUTION_COLORS[k]} />
              ))}
              <Bar dataKey="adRevenue" name="Ad Revenue" stackId="mtx" fill="#94A3B8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Donut chart for MTX attribution split */}
      {donutData.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ ...CARD, padding: 20 }}>
            <p style={LABEL}>MTX Attribution Split — {selectedFY}</p>
            <div style={{ height: 200, marginTop: 10 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={45}>
                    {donutData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmtRevK(v)} contentStyle={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: "11px" }} />
                  <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: "10px", color: "var(--text-2)" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ ...CARD, padding: 20, overflowY: "auto", maxHeight: 280 }}>
            <p style={{ ...LABEL, marginBottom: 12 }}>Attribution Breakdown</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {donutData.sort((a, b) => b.value - a.value).map((d) => {
                const pct = totalMTX ? (d.value / totalMTX) * 100 : 0;
                return (
                  <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <span style={{ fontSize: "11px", color: "var(--text-2)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
                        <span style={{ fontSize: "11px", color: "var(--text-3)", flexShrink: 0, marginLeft: 8 }}>{pct.toFixed(1)}%</span>
                      </div>
                      <div style={{ height: 3, background: "var(--surface-3)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: d.color, borderRadius: 2 }} />
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", color: "var(--text-1)", fontWeight: 600, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                      {fmtRevK(d.value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Metric palette & helpers ──────────────────────────────────────────────────

const METRIC_COLORS = [
  "#5B5CF6", "#34D399", "#F59E0B", "#EF4444", "#60A5FA",
  "#A78BFA", "#FB923C", "#2DD4BF", "#F472B6", "#FACC15",
];

// Columns returned by Redash that we never want to display
const EXCLUDED_COLS = new Set(["game_name", "telemetry_installs", "telemetry_mtx_revenue"]);

// Columns that are counts (no dollar sign, show as daily average)
const COUNT_COL_RE = /spenders?|^dau$|installs?|users?|sessions?|logins?|payers?/i;

function isRevCol(col: string): boolean {
  if (COUNT_COL_RE.test(col)) return false;
  return /revenue|mtx|ad_rev|lto|iap|ltv|arpu|arpdau/i.test(col);
}

// Format a metric value — no $ for count metrics
function fmtMetric(v: number, col: string): string {
  const big = Math.abs(v);
  if (isRevCol(col)) {
    if (big >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
    if (big >= 1_000)     return `$${(v / 1_000).toFixed(2)}K`;
    return `$${v.toFixed(2)}`;
  }
  if (big >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (big >= 1_000)     return `${(v / 1_000).toFixed(2)}K`;
  return Math.round(v).toLocaleString();
}

// Aggregate a column: sum for revenue, daily average for counts
function aggregateCol(rows: { metrics: Record<string, number> }[], col: string): number {
  if (!rows.length) return 0;
  const sum = rows.reduce((s, r) => s + (r.metrics[col] ?? 0), 0);
  return isRevCol(col) ? sum : sum / rows.length;
}

// Aggregate cforecast rows by month for a field.
// Uses date-based filtering as primary (rows >= minDate are plan rows),
// with isEstimate as fallback so either mechanism works.
function cfMonthly(
  rows: { date: string; isEstimate: boolean }[],
  field: string,
  minDate?: string,          // if provided, include any row with date >= minDate
): Record<string, number> {
  const acc: Record<string, number> = {};
  for (const r of rows) {
    const isPlan = r.isEstimate || (minDate != null && r.date >= minDate);
    if (!isPlan) continue;
    const val = (r as unknown as Record<string, unknown>)[field];
    if (typeof val !== "number") continue;
    const month = r.date.slice(0, 7);
    acc[month] = (acc[month] ?? 0) + val;
  }
  return acc;
}

// KEY METRICS shown in the Estimate vs Actuals comparison
const KEY_METRICS = [
  { label: "Total Revenue", cfField: "totalRevenue", isRev: true,  color: "#5B5CF6" },
  { label: "MTX Revenue",   cfField: "mtxRevenue",   isRev: true,  color: "#34D399" },
  { label: "Ad Revenue",    cfField: "adRevenue",    isRev: true,  color: "#F59E0B" },
  { label: "DAU",           cfField: "",             isRev: false, color: "#60A5FA" },
  { label: "Installs",      cfField: "",             isRev: false, color: "#FB923C" },
] as const;

// Map a Redash column name to a KEY_METRICS label.
// NOTE: Redash query 128 (daily-revenue) returns a single column called "revenue"
// which the team confirmed represents MTX Revenue.
function redashColToKey(col: string): string | null {
  const c = col.toLowerCase();
  // Exact match first — Redash query 128 specific
  if (c === "revenue")           return "MTX Revenue";
  // Named columns
  if (/total_rev|total.*revenue/.test(c)) return "Total Revenue";
  if (/mtx|microtransaction/.test(c))     return "MTX Revenue";
  if (/ad_rev|ad.*revenue/.test(c))       return "Ad Revenue";
  if (/^dau$|daily_active/.test(c))       return "DAU";
  if (/^installs?$/.test(c))              return "Installs";
  return null;
}

// ── Plan vs Actuals Tab ────────────────────────────────────────────────────────

// Sunday-start week key from a date string → "YYYY-MM-DD" of that Sunday
function weekStart(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() - d.getDay());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function PlanActualsTab({ vintageStore }: { vintageStore: VintageStore }) {
  const vintages: EstimateVintage[] = ["march", "july", "october", "january"];
  const { data: rdData, loading: rdLoading, error: rdError, refresh: rdRefresh } = useRedashActuals();

  const latestVintage = vintages.find(v => vintageStore[v]);
  const latestFile    = latestVintage ? vintageStore[latestVintage] : null;

  // FY start = EA fiscal week start for FY27 (March 29, 2026)
  // Priority: FY27 from uploaded file → first estimate FY → hardcoded FY27 default
  const fyStartDate = useMemo(() => {
    if (latestFile) {
      const fy27 = latestFile.fiscalYears.find(f => f.label === "FY27");
      if (fy27) return eaFYStartDate(fy27.calendarYear);
      const estFY = latestFile.fiscalYears.find(f => f.isEstimate);
      if (estFY) return eaFYStartDate(estFY.calendarYear);
    }
    return eaFYStartDate(2026); // FY27 default = 2026-03-29
  }, [latestFile]);

  const todayISO = new Date().toISOString().slice(0, 10);
  const maxDate  = rdData?.rows?.length
    ? rdData.rows[rdData.rows.length - 1].date
    : todayISO;

  const [dateFrom, setDateFrom] = useState("2026-03-25");
  const [dateTo,   setDateTo]   = useState("");
  const [chartView, setChartView] = useState<"daily" | "weekly" | "monthly">("daily");
  const effFrom = dateFrom || fyStartDate;
  const effTo   = dateTo   || maxDate;

  const inputStyle: React.CSSProperties = {
    background: "var(--surface-3)", border: "1px solid var(--border-strong)", borderRadius: 6,
    padding: "4px 8px", fontSize: "12px", color: "var(--text-1)", cursor: "pointer", colorScheme: "dark",
  };
  const btnS = (active: boolean): React.CSSProperties => ({
    padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
    borderColor: active ? "var(--accent)" : "var(--border)",
    background:  active ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
    color:       active ? "var(--accent)" : "var(--text-2)",
  });

  // Redash data filtered to date range
  const filteredRd = useMemo(() =>
    (rdData?.rows ?? []).filter(r => r.date >= effFrom && r.date <= effTo),
  [rdData, effFrom, effTo]);

  // Visible Redash columns (no excluded)
  const visibleCols = useMemo(() =>
    (rdData?.columns ?? []).filter(c => !EXCLUDED_COLS.has(c)),
  [rdData]);

  // Redash column → KEY_METRICS label map
  const redashMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const col of visibleCols) {
      const key = redashColToKey(col);
      if (key && !m[key]) m[key] = col;
    }
    return m;
  }, [visibleCols]);

  // Monthly actuals per Redash column
  const actualsByMonth = useMemo(() => {
    const acc:   Record<string, Record<string, number>> = {};
    const count: Record<string, Record<string, number>> = {};
    for (const r of filteredRd) {
      const month = r.date.slice(0, 7);
      for (const col of visibleCols) {
        if (!acc[col]) { acc[col] = {}; count[col] = {}; }
        acc[col][month]   = (acc[col][month]   ?? 0) + (r.metrics[col] ?? 0);
        count[col][month] = (count[col][month] ?? 0) + 1;
      }
    }
    for (const col of visibleCols) {
      if (!isRevCol(col) && acc[col]) {
        for (const m of Object.keys(acc[col]))
          acc[col][m] = acc[col][m] / (count[col][m] ?? 1);
      }
    }
    return acc;
  }, [filteredRd, visibleCols]);

  const hasActuals = filteredRd.length > 0;
  const hasVintage = !!latestFile;

  // The latest date we have actual Redash data for — used to cap plan YTD so
  // we compare plan and actual over the SAME date range (not full months vs partial)
  const actualMaxDate = useMemo(() =>
    filteredRd.reduce((max, r) => r.date > max ? r.date : max, ""),
  [filteredRd]);

  // Plan YTD = sum daily plan rows in effFrom..min(actualMaxDate, effTo)
  // Using daily rows (not cfMonthly) so partial months are handled correctly
  const planYTD = useCallback((cfField: string) => {
    if (!cfField || !latestFile) return null;
    // Cap the upper bound to the last date we have actuals, so we don't count
    // future plan days that actuals haven't caught up to yet
    const capDate = actualMaxDate && actualMaxDate < effTo ? actualMaxDate : effTo;
    const rows = latestFile.cforecastRows.filter(r =>
      r.date >= effFrom && r.date <= capDate);
    return rows.reduce((s, r) => {
      const v = (r as unknown as Record<string, unknown>)[cfField];
      return s + (typeof v === "number" ? v : 0);
    }, 0);
  }, [latestFile, effFrom, effTo, fyStartDate, actualMaxDate]);

  // Actual YTD for a redash column
  const actualYTD = useCallback((rdCol: string): number | null => {
    if (!rdCol || !filteredRd.length) return null;
    return aggregateCol(filteredRd, rdCol);
  }, [filteredRd]);

  // Build chart data points respecting chartView (daily / weekly / monthly)
  const buildPts = useCallback((
    cfField: string,
    rdCol: string | undefined,
    hasRdData: boolean,
  ): { label: string; plan: number | null; actual: number | null }[] => {

    if (chartView === "daily") {
      const planRows = (latestFile?.cforecastRows ?? []).filter(r =>
        r.date >= effFrom && r.date <= effTo);
      const planByDate: Record<string, number> = {};
      for (const r of planRows) {
        if (!cfField) continue;
        const v = (r as unknown as Record<string, unknown>)[cfField];
        if (typeof v === "number") planByDate[r.date] = (planByDate[r.date] ?? 0) + v;
      }
      const actualByDate: Record<string, number> = {};
      if (hasRdData && rdCol) {
        for (const r of filteredRd) actualByDate[r.date] = r.metrics[rdCol] ?? 0;
      }
      const all = new Set([...Object.keys(planByDate), ...Object.keys(actualByDate)]);
      return [...all].sort().map(d => ({
        label:  d.slice(5),
        plan:   planByDate[d]   != null ? planByDate[d]   : null,
        actual: actualByDate[d] != null ? actualByDate[d] : null,
      }));
    }

    if (chartView === "weekly") {
      const planRows = (latestFile?.cforecastRows ?? []).filter(r =>
        r.date >= effFrom && r.date <= effTo);
      const planByWk: Record<string, number> = {};
      for (const r of planRows) {
        if (!cfField) continue;
        const v = (r as unknown as Record<string, unknown>)[cfField];
        if (typeof v === "number") {
          const wk = weekStart(r.date);
          planByWk[wk] = (planByWk[wk] ?? 0) + v;
        }
      }
      const actualByWk: Record<string, number> = {};
      const actualCnt:  Record<string, number> = {};
      if (hasRdData && rdCol) {
        for (const r of filteredRd) {
          const wk = weekStart(r.date);
          actualByWk[wk] = (actualByWk[wk] ?? 0) + (r.metrics[rdCol] ?? 0);
          actualCnt[wk]  = (actualCnt[wk]  ?? 0) + 1;
        }
        if (!isRevCol(rdCol)) {
          for (const wk of Object.keys(actualByWk))
            actualByWk[wk] = actualByWk[wk] / (actualCnt[wk] ?? 1);
        }
      }
      const all = new Set([...Object.keys(planByWk), ...Object.keys(actualByWk)]);
      return [...all].sort().map(wk => ({
        label:  wk.slice(5),   // MM-DD
        plan:   planByWk[wk]   != null ? planByWk[wk]   : null,
        actual: actualByWk[wk] != null ? actualByWk[wk] : null,
      }));
    }

    // Monthly
    const cfPlan = cfField ? cfMonthly(latestFile?.cforecastRows ?? [], cfField, effFrom) : {};
    const lo = effFrom.slice(0, 7), hi = effTo.slice(0, 7);
    const monthSet = new Set([
      ...Object.keys(cfPlan),
      ...(hasRdData && rdCol ? Object.keys(actualsByMonth[rdCol] ?? {}) : []),
    ]);
    return [...monthSet].filter(m => m >= lo && m <= hi).sort().map(m => ({
      label:  m.slice(5),
      plan:   cfPlan[m] != null ? cfPlan[m] : null,
      actual: hasRdData && rdCol ? (actualsByMonth[rdCol]?.[m] ?? null) : null,
    }));
  }, [chartView, latestFile, fyStartDate, effFrom, effTo, filteredRd, actualsByMonth]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* ── Controls bar ── */}
      <div style={{ ...CARD, padding: "14px 18px", display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        {/* Redash status */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {rdLoading
            ? <RefreshCw style={{ width: 13, height: 13, color: "var(--text-3)", animation: "spin 1s linear infinite" }} />
            : rdError
              ? <AlertCircle style={{ width: 13, height: 13, color: "var(--red-text)" }} />
              : <CheckCircle2 style={{ width: 13, height: 13, color: "var(--green)" }} />}
          <span style={{ fontSize: "11px", color: rdLoading ? "var(--text-3)" : rdError ? "var(--red-text)" : "var(--green)" }}>
            {rdLoading ? "Loading…" : rdError ? "Redash error" : `${rdData?.rows.length ?? 0} days loaded`}
          </span>
          {!rdLoading && !rdError && rdData?.rows?.length && (
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
              · latest: <strong style={{ color: "var(--text-2)" }}>{rdData.rows[rdData.rows.length - 1].date}</strong>
              {rdData.fetchedAt && (() => {
                const mins = Math.round((Date.now() - new Date(rdData.fetchedAt).getTime()) / 60000);
                const ago = mins < 1 ? "just now" : mins < 60 ? `${mins}m ago` : `${Math.round(mins/60)}h ago`;
                return <span style={{ color: "var(--text-3)" }}> · fetched {ago}</span>;
              })()}
            </span>
          )}
          {rdError && <span style={{ fontSize: "10px", color: "var(--text-3)", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rdError}</span>}
        </div>

        <div style={{ width: 1, height: 20, background: "var(--border)" }} />

        {/* Date range */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "var(--text-3)" }}>From</span>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={inputStyle} />
          <span style={{ fontSize: "12px", color: "var(--text-3)" }}>To</span>
          <input type="date" value={dateTo || effTo} onChange={e => setDateTo(e.target.value)} style={inputStyle} />
          <button onClick={() => { setDateFrom("2026-03-25"); setDateTo(""); }} style={{ padding: "3px 8px", borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", fontSize: "10px", color: "var(--text-3)", cursor: "pointer" }}>Reset</button>
        </div>

        {/* Quick presets */}
        <div style={{ display: "flex", gap: 4 }}>
          {([["30d","30d"],["90d","90d"],["ytd","FY YTD"],["all","All"]] as const).map(([key, label]) => (
            <button key={key} style={btnS(false)} onClick={() => {
              if (key === "30d") { const s = new Date(maxDate); s.setDate(s.getDate() - 30); setDateFrom(s.toISOString().slice(0,10)); setDateTo(maxDate); }
              if (key === "90d") { const s = new Date(maxDate); s.setDate(s.getDate() - 90); setDateFrom(s.toISOString().slice(0,10)); setDateTo(maxDate); }
              if (key === "ytd") { setDateFrom(fyStartDate); setDateTo(maxDate); }
              if (key === "all") { setDateFrom(""); setDateTo(""); }
            }}>{label}</button>
          ))}
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          {latestVintage && (
            <span style={{ fontSize: "10px", padding: "2px 8px", borderRadius: 4, background: "rgba(91,92,246,0.12)", color: "var(--accent)", border: "1px solid rgba(91,92,246,0.25)" }}>
              {VINTAGE_LABELS[latestVintage]}
            </span>
          )}
          <button onClick={rdRefresh} style={{ ...btnS(false), display: "flex", alignItems: "center", gap: 4 }}>
            <RefreshCw style={{ width: 10, height: 10 }} /> Refresh
          </button>
        </div>
      </div>

      {/* No data empty state */}
      {!hasVintage && !hasActuals && (
        <div style={{ ...CARD, padding: 48, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <BarChart2 style={{ width: 32, height: 32, color: "var(--text-3)" }} />
          <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-2)" }}>No data yet</p>
          <p style={{ fontSize: "11px", color: "var(--text-3)" }}>Upload an estimate in Manage Estimates and connect Redash actuals to see comparisons.</p>
        </div>
      )}

      {/* ── KPI Summary Cards ── */}
      {(hasVintage || hasActuals) && (() => {
        const kpiMetrics = [
          { label: "Total Revenue", cfField: "totalRevenue", isRev: true,  color: "#5B5CF6" },
          { label: "MTX Revenue",   cfField: "mtxRevenue",   isRev: true,  color: "#34D399" },
          { label: "Ad Revenue",    cfField: "adRevenue",    isRev: true,  color: "#F59E0B" },
        ] as const;
        return (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {kpiMetrics.map(km => {
              const rdCol    = redashMap[km.label];
              const plan     = planYTD(km.cfField);
              const actual   = rdCol ? actualYTD(rdCol) : null;
              const variance = plan && actual != null && plan !== 0
                ? ((actual - plan) / Math.abs(plan)) * 100 : null;
              return (
                <div key={km.label} style={{ ...CARD, padding: "16px 18px", borderLeft: `3px solid ${km.color}` }}>
                  <p style={{ ...LABEL, marginBottom: 6 }}>{km.label}</p>
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
                    {actual != null ? (
                      <div>
                        <p style={{ fontSize: "22px", fontWeight: 700, color: km.color, letterSpacing: "-0.02em", lineHeight: 1 }}>{fmtRevK(actual)}</p>
                        <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>Actual YTD</p>
                      </div>
                    ) : (
                      <div>
                        <p style={{ fontSize: "22px", fontWeight: 700, color: km.color, letterSpacing: "-0.02em", lineHeight: 1 }}>{plan != null ? fmtRevK(plan) : "—"}</p>
                        <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>Plan YTD</p>
                      </div>
                    )}
                    {actual != null && plan != null && (
                      <div>
                        <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-3)" }}>{fmtRevK(plan)}</p>
                        <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>Plan</p>
                      </div>
                    )}
                  </div>
                  {variance != null ? (
                    <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{
                        fontSize: "11px", fontWeight: 700, padding: "2px 7px", borderRadius: 4,
                        color: variance >= 0 ? "var(--green)" : "var(--red-text)",
                        background: variance >= 0 ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                        border: `1px solid ${variance >= 0 ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
                      }}>
                        {variance >= 0 ? "+" : ""}{variance.toFixed(2)}% vs plan
                      </span>
                    </div>
                  ) : actual == null ? (
                    <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 6, fontStyle: "italic" }}>Actuals not connected for this metric</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* ── Comparison Line Charts — one per KEY metric ── */}
      {(hasVintage || hasActuals) && (() => {
        const chartMetrics = [
          { label: "MTX Revenue",   cfField: "mtxRevenue",   isRev: true,  color: "#34D399" },
          { label: "Ad Revenue",    cfField: "adRevenue",    isRev: true,  color: "#F59E0B" },
          { label: "Total Revenue", cfField: "totalRevenue", isRev: true,  color: "#5B5CF6" },
        ] as const;

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {/* View toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: "11px", color: "var(--text-3)", marginRight: 2 }}>View</span>
              {(["daily", "weekly", "monthly"] as const).map(v => (
                <button key={v} style={btnS(chartView === v)} onClick={() => setChartView(v)}>
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>

            {chartMetrics.map(km => {
              const rdCol     = redashMap[km.label];
              const hasRdData = !!rdCol && hasActuals;
              const pts       = buildPts(km.cfField, rdCol, hasRdData);
              const hasPlan   = pts.some(p => p.plan != null);

              if (!hasPlan && !hasRdData) return null;

              const plan     = planYTD(km.cfField);
              const actual   = rdCol ? actualYTD(rdCol) : null;
              const variance = plan && actual != null && plan !== 0
                ? ((actual - plan) / Math.abs(plan)) * 100 : null;

              // X-axis tick interval: show ~6-8 ticks regardless of view density
              const tickInterval = Math.max(0, Math.floor(pts.length / 7) - 1);

              const planCount = pts.filter(p => p.plan != null).length;
              const viewUnit  = chartView === "daily" ? "d" : chartView === "weekly" ? "wk" : "mo";

              return (
                <div key={km.label} style={{ ...CARD, padding: 20 }}>
                  {/* Header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: km.color, flexShrink: 0 }} />
                    <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-1)" }}>{km.label}</p>
                    {variance != null && (
                      <span style={{
                        fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: 4,
                        color: variance >= 0 ? "var(--green)" : "var(--red-text)",
                        background: variance >= 0 ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                        border: `1px solid ${variance >= 0 ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
                      }}>
                        {variance >= 0 ? "+" : ""}{variance.toFixed(2)}% vs plan
                      </span>
                    )}
                    <div style={{ marginLeft: "auto", display: "flex", gap: 14, alignItems: "center" }}>
                      {hasPlan && (
                        <span style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 5 }}>
                          <span style={{ width: 20, height: 2, display: "inline-block", borderRadius: 1,
                            backgroundImage: `repeating-linear-gradient(90deg, ${km.color} 0 5px, transparent 5px 8px)`,
                            opacity: 0.7 }} />
                          Plan ({planCount}{viewUnit})
                        </span>
                      )}
                      {!hasPlan && hasVintage && (
                        <span style={{ fontSize: "10px", color: "var(--amber)", fontStyle: "italic" }}>⚠ No plan data</span>
                      )}
                      {hasRdData && (
                        <span style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 5 }}>
                          <span style={{ width: 20, height: 2, background: km.color, display: "inline-block", borderRadius: 1 }} />
                          Actual
                        </span>
                      )}
                      {!hasRdData && (
                        <span style={{ fontSize: "10px", color: "var(--amber)", fontStyle: "italic" }}>⚠ No actuals connected</span>
                      )}
                    </div>
                  </div>

                  {pts.length === 0 ? (
                    <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No data in selected range</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={pts} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 10, fill: "var(--text-3)" }}
                          tickLine={false} axisLine={false}
                          interval={tickInterval}
                        />
                        <YAxis
                          tickFormatter={fmtRevK}
                          tick={{ fontSize: 10, fill: "var(--text-3)" }}
                          tickLine={false} axisLine={false} width={52}
                        />
                        <Tooltip
                          contentStyle={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }}
                          formatter={(v: number, name: string) => [fmtRevK(v), name === "plan" ? "Plan" : "Actual"]}
                        />
                        {hasPlan && (
                          <Line
                            type="monotone" dataKey="plan" name="plan"
                            stroke={km.color} strokeWidth={1.5} dot={false}
                            strokeDasharray="6 3" strokeOpacity={0.6}
                            connectNulls
                          />
                        )}
                        {hasRdData && (
                          <Line
                            type="monotone" dataKey="actual" name="actual"
                            stroke={km.color} strokeWidth={2.5} dot={false}
                            connectNulls
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* ── Vintage status ── */}
      <div style={{ ...CARD, padding: 20 }}>
        <p style={{ ...LABEL, marginBottom: 14 }}>Estimate Vintage Status</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {vintages.map(v => {
            const file = vintageStore[v];
            return (
              <div key={v} style={{
                ...CARD, padding: "12px 16px", display: "flex", gap: 12, alignItems: "center",
                borderColor: file ? "rgba(34,197,94,0.25)" : "var(--border)",
                background:  file ? "rgba(34,197,94,0.04)" : "var(--surface-2)",
              }}>
                {file
                  ? <CheckCircle2 style={{ width: 16, height: 16, color: "var(--green)", flexShrink: 0 }} />
                  : <Clock        style={{ width: 16, height: 16, color: "var(--text-3)", flexShrink: 0 }} />}
                <div>
                  <p style={{ fontSize: "12px", fontWeight: 600, color: file ? "var(--text-1)" : "var(--text-3)" }}>{VINTAGE_LABELS[v]}</p>
                  <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 1 }}>{file ? `Uploaded · ${file.fileName}` : "Not yet uploaded"}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Content Calendar Tab ───────────────────────────────────────────────────────
function CalendarTab({ file }: { file: EAForecastFile }) {
  const [filterFY, setFilterFY] = useState<string>("all");
  const entries = filterFY === "all"
    ? file.calendarEntries
    : file.calendarEntries.filter((e) => e.fy === filterFY);

  // Group by EA week
  const byWeek = entries.reduce<Record<string, ContentCalendarEntry[]>>((acc, e) => {
    const key = `${e.fy}-W${e.eaWeek}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(e);
    return acc;
  }, {});

  const weeks = Object.keys(byWeek).sort();
  const fyList = Array.from(new Set(file.calendarEntries.map((e) => e.fy))).sort();

  if (entries.length === 0) {
    return (
      <div style={{ ...CARD, padding: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Calendar style={{ width: 32, height: 32, color: "var(--text-3)" }} />
        <p style={{ color: "var(--text-3)", fontSize: "13px" }}>No calendar entries found in Dates sheet</p>
        <p style={{ color: "var(--text-3)", fontSize: "11px", textAlign: "center" }}>
          Make sure your workbook has a Dates sheet with Date and content label columns.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Filter:</span>
        <button onClick={() => setFilterFY("all")} style={{
          padding: "3px 10px", borderRadius: 20, fontSize: "11px", fontWeight: 500, cursor: "pointer",
          border: `1px solid ${filterFY === "all" ? "var(--accent)" : "var(--border)"}`,
          background: filterFY === "all" ? "rgba(91,92,246,0.1)" : "transparent",
          color: filterFY === "all" ? "var(--accent)" : "var(--text-3)",
        }}>All</button>
        {fyList.map((fy) => (
          <button key={fy} onClick={() => setFilterFY(fy)} style={{
            padding: "3px 10px", borderRadius: 20, fontSize: "11px", fontWeight: 500, cursor: "pointer",
            border: `1px solid ${filterFY === fy ? "var(--accent)" : "var(--border)"}`,
            background: filterFY === fy ? "rgba(91,92,246,0.1)" : "transparent",
            color: filterFY === fy ? "var(--accent)" : "var(--text-3)",
          }}>{fy}</button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {weeks.map((wk) => {
          const wkEntries = byWeek[wk];
          const first = wkEntries[0];
          return (
            <div key={wk} style={{ ...CARD, padding: 0, overflow: "hidden" }}>
              <div style={{
                padding: "8px 14px", background: "var(--surface-2)",
                borderBottom: "1px solid var(--border)",
                display: "flex", gap: 10, alignItems: "center",
              }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent)" }}>
                  {first.fy} · EA Week {first.eaWeek}
                </span>
                <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                  Starting {first.date}
                </span>
              </div>
              <div style={{ padding: "8px 14px", display: "flex", flexWrap: "wrap", gap: 6 }}>
                {wkEntries.map((e, i) => (
                  <span key={i} style={{
                    padding: "3px 10px", borderRadius: 20, fontSize: "11px", fontWeight: 500,
                    background: "var(--surface-3)", color: "var(--text-2)",
                    border: "1px solid var(--border)",
                  }}>
                    {e.label}{e.type ? ` · ${e.type}` : ""}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Upload / Manage Tab ────────────────────────────────────────────────────────
function UploadTab({ vintageStore, onUpload, onDelete }: {
  vintageStore: VintageStore;
  onUpload: (v: EstimateVintage, file: EAForecastFile) => void;
  onDelete: (v: EstimateVintage) => void;
}) {
  const vintages: EstimateVintage[] = ["march", "july", "october", "january"];
  const [uploadingFor, setUploadingFor] = useState<EstimateVintage | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EstimateVintage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastDebug, setLastDebug] = useState<{ vintage: EstimateVintage; info: CforecastDebugInfo } | null>(null);
  const replaceInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFile = async (v: EstimateVintage, f: File) => {
    setUploadingFor(v);
    setError(null);
    try {
      const buffer = await f.arrayBuffer();
      const result = parseEAWorkbook(buffer, f.name, v);
      if (result.error || !result.file) {
        setError(result.error ?? "Unknown parse error");
      } else {
        onUpload(v, result.file);
        if (result.cforecastDebug) {
          setLastDebug({ vintage: v, info: result.cforecastDebug });
        }
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setUploadingFor(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ ...CARD, padding: "14px 18px" }}>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 4 }}>Estimate Vintage System</p>
        <p style={{ fontSize: "11px", color: "var(--text-3)", lineHeight: 1.6 }}>
          EA uses four estimate revisions per fiscal year: <strong style={{ color: "var(--text-2)" }}>March → July → October → January</strong>.
          Upload each when available — the Plan vs Actuals tab will overlay them for comparison.
          All estimates use EA fiscal calendar (week starts Sunday, FY = April 1 → March 31).
        </p>
      </div>

      {error && (
        <div style={{
          ...CARD, padding: "12px 16px", display: "flex", gap: 10, alignItems: "center",
          borderColor: "rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.06)",
        }}>
          <AlertCircle style={{ width: 14, height: 14, color: "var(--red)", flexShrink: 0 }} />
          <span style={{ fontSize: "12px", color: "var(--red-text)" }}>{error}</span>
          <button onClick={() => setError(null)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "var(--text-3)" }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 14 }}>
        {vintages.map((v) => {
          const existing = vintageStore[v];
          const isUploading = uploadingFor === v;
          const isConfirmingDelete = confirmDelete === v;

          return (
            <div key={v} style={{
              ...CARD, padding: 16,
              borderColor: existing ? "rgba(34,197,94,0.2)" : "var(--border)",
            }}>
              {/* Header row */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: existing ? "rgba(34,197,94,0.1)" : "var(--surface-3)",
                }}>
                  {isUploading ? (
                    <RefreshCw style={{ width: 14, height: 14, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
                  ) : existing ? (
                    <CheckCircle2 style={{ width: 14, height: 14, color: "var(--green)" }} />
                  ) : (
                    <FileSpreadsheet style={{ width: 14, height: 14, color: "var(--text-3)" }} />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>{VINTAGE_LABELS[v]}</p>
                  {existing && (
                    <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {existing.fileName}
                    </p>
                  )}
                </div>
              </div>

              {existing ? (
                <>
                  {/* File stats */}
                  <div style={{ fontSize: "11px", color: "var(--text-3)", lineHeight: 1.7, marginBottom: 12,
                    padding: "8px 10px", background: "var(--surface-2)", borderRadius: 6 }}>
                    <p>📊 {existing.summaryRows.length} metrics · {existing.cforecastRows.length} daily rows</p>
                    <p>📅 {existing.calendarEntries.length} calendar entries</p>
                    <p>🕒 Uploaded {new Date(existing.uploadedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>

                  {/* Delete confirm state */}
                  {isConfirmingDelete ? (
                    <div style={{
                      padding: "10px 12px", borderRadius: 8,
                      background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)",
                    }}>
                      <p style={{ fontSize: "11px", color: "var(--red-text)", marginBottom: 8 }}>
                        Remove <strong>{VINTAGE_LABELS[v]}</strong>? This also clears localStorage.
                      </p>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          onClick={() => { onDelete(v); setConfirmDelete(null); }}
                          style={{
                            flex: 1, padding: "5px 0", borderRadius: 6, fontSize: "11px", fontWeight: 600,
                            background: "var(--red)", border: "none", color: "#fff", cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setConfirmDelete(null)}
                          style={{
                            flex: 1, padding: "5px 0", borderRadius: 6, fontSize: "11px", fontWeight: 500,
                            background: "var(--surface-3)", border: "1px solid var(--border)", color: "var(--text-2)", cursor: "pointer",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Action buttons */
                    <div style={{ display: "flex", gap: 6 }}>
                      {/* Replace */}
                      <button
                        onClick={() => replaceInputRefs.current[v]?.click()}
                        style={{
                          flex: 1, padding: "6px 0", borderRadius: 6, fontSize: "11px", fontWeight: 500,
                          background: "var(--surface-3)", border: "1px solid var(--border-strong)",
                          color: "var(--text-2)", cursor: "pointer", display: "flex", alignItems: "center",
                          justifyContent: "center", gap: 5,
                        }}
                      >
                        <Upload style={{ width: 11, height: 11 }} />
                        Replace
                      </button>
                      {/* Delete */}
                      <button
                        onClick={() => setConfirmDelete(v)}
                        style={{
                          padding: "6px 10px", borderRadius: 6, fontSize: "11px",
                          background: "transparent", border: "1px solid rgba(239,68,68,0.3)",
                          color: "var(--red-text)", cursor: "pointer", display: "flex", alignItems: "center", gap: 4,
                        }}
                      >
                        <X style={{ width: 11, height: 11 }} />
                        Delete
                      </button>
                      {/* Hidden file input for replace */}
                      <input
                        ref={(el) => { replaceInputRefs.current[v] = el; }}
                        type="file" accept=".xlsx,.xls"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFile(v, f);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <UploadZone compact onFile={(f) => handleFile(v, f)} />
              )}
            </div>
          );
        })}
      </div>

      {/* Debug panel— shows column detection results after upload */}
      {lastDebug && (
        <div style={{ ...CARD, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>
              🔍 Column Detection — {VINTAGE_LABELS[lastDebug.vintage]}
            </p>
            <button onClick={() => setLastDebug(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)" }}>
              <X style={{ width: 12, height: 12 }} />
            </button>
          </div>
          <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 8 }}>
            Header found at row <strong style={{ color: "var(--text-2)" }}>{lastDebug.info.headerRowIndex}</strong>
            {" · "}{lastDebug.info.totalRowsParsed} data rows parsed
          </p>

          {/* Full header row */}
          <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)", marginBottom: 4 }}>All column headers:</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {lastDebug.info.headerRowRaw.map((h, i) => (
              h ? (
                <span key={i} style={{
                  fontSize: "10px", padding: "2px 7px", borderRadius: 4,
                  background: lastDebug.info.detectedCols[String(i)]
                    ? "rgba(34,197,94,0.12)" : "var(--surface-3)",
                  border: `1px solid ${lastDebug.info.detectedCols[String(i)] ? "rgba(34,197,94,0.3)" : "var(--border)"}`,
                  color: lastDebug.info.detectedCols[String(i)] ? "var(--green)" : "var(--text-3)",
                }}>
                  {i}: {h}
                </span>
              ) : null
            ))}
          </div>

          {/* Detected mappings */}
          <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)", marginBottom: 4 }}>
            ✅ Mapped ({Object.keys(lastDebug.info.detectedCols).length}):
          </p>
          {Object.keys(lastDebug.info.detectedCols).length === 0 ? (
            <p style={{ fontSize: "11px", color: "var(--red-text)", marginBottom: 8 }}>
              ⚠️ No revenue columns were matched — aliases may not match your column headers above.
              Share this panel with your developer to update the column aliases.
            </p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {Object.entries(lastDebug.info.detectedCols).map(([col, info]) => (
                <span key={col} style={{
                  fontSize: "10px", padding: "2px 7px", borderRadius: 4,
                  background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", color: "var(--green)",
                }}>
                  {info}
                </span>
              ))}
            </div>
          )}

          {/* Unmapped columns */}
          {Object.keys(lastDebug.info.unmappedCols).length > 0 && (
            <>
              <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)", marginBottom: 4 }}>
                ❌ Unmatched columns (these need alias rules):
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {Object.entries(lastDebug.info.unmappedCols).map(([col, h]) => (
                  <span key={col} style={{
                    fontSize: "10px", padding: "2px 7px", borderRadius: 4,
                    background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "var(--red-text)",
                  }}>
                    {col}: {h}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Live Estimate Tab ──────────────────────────────────────────────────────────

/** Returns the last Sunday on or before April 1 for a given calendar year (EA FY start). */
function eaFYStartDate(calYear: number): string {
  const april1 = new Date(calYear, 3, 1); // April 1 local
  const dow = april1.getDay(); // 0=Sun
  const start = new Date(calYear, 3, 1 - dow); // back to previous/same Sunday
  // Format as YYYY-MM-DD using local date components (avoid toISOString UTC shift)
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, "0");
  const d = String(start.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function LiveEstimateTab({ file }: { file: EAForecastFile }) {
  const todayISO = new Date().toISOString().split("T")[0];

  // Default: FY27, starting last Sunday ≤ April 1 of the FY start year
  const defaultFYMeta = file.fiscalYears.find((f) => f.label === "FY27") ?? file.fiscalYears[0];
  const defaultFYStart = defaultFYMeta ? eaFYStartDate(defaultFYMeta.calendarYear) : "2026-03-29";

  const [selectedFY, setSelectedFY] = useState(defaultFYMeta?.label ?? "FY27");
  const [fyStartDate, setFyStartDate] = useState(defaultFYStart);
  const [cutoffDate, setCutoffDate] = useState(todayISO);

  const handleFYChange = (fy: string) => {
    setSelectedFY(fy);
    const meta = file.fiscalYears.find((f) => f.label === fy);
    if (meta) setFyStartDate(eaFYStartDate(meta.calendarYear));
  };

  // Filter by date range only — fyStartDate may include last-FY carryover days
  const filteredRows = file.cforecastRows.filter(
    (r) => r.date >= fyStartDate && r.date <= cutoffDate
  );
  const fyMeta = file.fiscalYears.find((f) => f.label === selectedFY);
  const weeklyRows = aggregateByWeek(filteredRows);

  const totals = filteredRows.reduce(
    (acc, r) => ({
      totalRevenue: acc.totalRevenue + r.totalRevenue,
      mtxRevenue: acc.mtxRevenue + r.mtxRevenue,
      adRevenue: acc.adRevenue + r.adRevenue,
      recpack: acc.recpack + r.recpack,
      specialEvents: acc.specialEvents + r.specialEvents,
      blackmarket: acc.blackmarket + r.blackmarket,
      crates: acc.crates + r.crates,
      vault: acc.vault + r.vault,
      lto: acc.lto + r.lto,
      baseline: acc.baseline + r.baseline,
      additionalRevenue: acc.additionalRevenue + r.additionalRevenue,
    }),
    { totalRevenue: 0, mtxRevenue: 0, adRevenue: 0, recpack: 0, specialEvents: 0, blackmarket: 0, crates: 0, vault: 0, lto: 0, baseline: 0, additionalRevenue: 0 }
  );

  // Weekly stacked bar data
  const weeklyChartData = weeklyRows.map((w) => ({
    label: `W${w.eaWeek}`,
    ...Object.fromEntries(REVENUE_ATTRIBUTION_KEYS.map((k) => [k, Math.round(w[k])])),
    adRevenue: Math.round(w.adRevenue),
  }));

  // Cumulative revenue line chart
  let cum = 0;
  const cumulativeData = weeklyRows.map((w) => {
    cum += w.totalRevenue;
    return { label: `W${w.eaWeek}`, cumulative: Math.round(cum), weekly: Math.round(w.totalRevenue) };
  });

  const inputStyle: React.CSSProperties = {
    background: "var(--surface-3)", border: "1px solid var(--border-strong)", borderRadius: 6,
    padding: "4px 8px", fontSize: "12px", color: "var(--text-1)", cursor: "pointer",
    colorScheme: "dark",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Controls bar */}
      <div style={{ ...CARD, padding: "14px 18px", display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "var(--text-3)" }}>Fiscal Year</span>
          <select value={selectedFY} onChange={(e) => handleFYChange(e.target.value)} style={inputStyle}>
            {file.fiscalYears.map((fy) => (
              <option key={fy.label} value={fy.label}>
                {fy.label}{fy.isEstimate ? " (Plan)" : " (Actual)"}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "var(--text-3)" }}>FY Start</span>
          <input type="date" value={fyStartDate} onChange={(e) => setFyStartDate(e.target.value)} style={inputStyle} />
          <button
            onClick={() => {
              const meta = file.fiscalYears.find((f) => f.label === selectedFY);
              if (meta) setFyStartDate(eaFYStartDate(meta.calendarYear));
            }}
            style={{ padding: "3px 8px", borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", fontSize: "10px", color: "var(--text-3)", cursor: "pointer" }}
          >Reset</button>
          <button
            onClick={() => {
              const meta = file.fiscalYears.find((f) => f.label === selectedFY);
              if (!meta) return;
              const base = new Date(eaFYStartDate(meta.calendarYear));
              base.setDate(base.getDate() - 4);
              const y = base.getFullYear();
              const m = String(base.getMonth() + 1).padStart(2, "0");
              const d = String(base.getDate()).padStart(2, "0");
              setFyStartDate(`${y}-${m}-${d}`);
            }}
            style={{ padding: "3px 8px", borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", fontSize: "10px", color: "var(--amber)", cursor: "pointer" }}
            title="Finance cutoff: start 4 days earlier to account for 1st party data delay"
          >−4d</button>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: "12px", color: "var(--text-3)" }}>Up to</span>
          <input type="date" value={cutoffDate} onChange={(e) => setCutoffDate(e.target.value)} style={inputStyle} />
          <button
            onClick={() => setCutoffDate(todayISO)}
            style={{ padding: "3px 8px", borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", fontSize: "10px", color: "var(--text-3)", cursor: "pointer" }}
          >Today</button>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: fyMeta?.isEstimate ? "var(--amber)" : "var(--green)" }} />
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
            {fyMeta?.isEstimate ? "Plan data" : "Actual data"} · {weeklyRows.length} weeks · {filteredRows.length} days
          </span>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div style={{ ...CARD, padding: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <BarChart2 style={{ width: 28, height: 28, color: "var(--text-3)" }} />
          <p style={{ color: "var(--text-3)", fontSize: "13px" }}>No Cforecast data for {selectedFY} in selected date range</p>
          <p style={{ color: "var(--text-3)", fontSize: "11px" }}>Try adjusting the FY Start or Cutoff date</p>
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {[
              { label: "Total Revenue", value: fmtRevK(totals.totalRevenue), sub: `${fyStartDate} → ${cutoffDate}` },
              { label: "MTX Revenue",   value: fmtRevK(totals.mtxRevenue),   sub: totals.totalRevenue ? `${((totals.mtxRevenue / totals.totalRevenue) * 100).toFixed(0)}% of total` : "—" },
              { label: "Ad Revenue",    value: fmtRevK(totals.adRevenue),    sub: totals.totalRevenue ? `${((totals.adRevenue / totals.totalRevenue) * 100).toFixed(0)}% of total` : "—" },
            ].map((c) => (
              <div key={c.label} style={{ ...CARD, padding: "14px 16px" }}>
                <p style={LABEL}>{c.label}</p>
                <p style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-1)", marginTop: 4 }}>{c.value}</p>
                <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>{c.sub}</p>
              </div>
            ))}
          </div>

          {/* Revenue attribution breakdown — secondary cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {REVENUE_ATTRIBUTION_KEYS.map((k) => {
              const val = totals[k as keyof typeof totals] as number;
              const pct = totals.mtxRevenue ? ((val / totals.mtxRevenue) * 100).toFixed(1) : "0";
              return (
                <div key={k} style={{ ...CARD, padding: "10px 14px", borderLeft: `3px solid ${REVENUE_ATTRIBUTION_COLORS[k]}` }}>
                  <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{REVENUE_ATTRIBUTION_LABELS[k]}</p>
                  <p style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-1)", marginTop: 3 }}>{fmtRevK(val)}</p>
                  <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 1 }}>{pct}% of MTX</p>
                </div>
              );
            })}
          </div>

          {/* Weekly stacked bar */}
          {weeklyChartData.length > 0 && (
            <div style={{ ...CARD, padding: 20 }}>
              <p style={LABEL}>Weekly Revenue by Attribution — {selectedFY} ({fyStartDate} → {cutoffDate})</p>
              <div style={{ height: 260, marginTop: 14 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyChartData} barCategoryGap="28%">
                    <XAxis dataKey="label" tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtRevK} tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
                    <Tooltip content={<ChartTip />} />
                    <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: "10px", color: "var(--text-2)", paddingTop: 8 }} />
                    {REVENUE_ATTRIBUTION_KEYS.map((k) => (
                      <Bar key={k} dataKey={k} name={REVENUE_ATTRIBUTION_LABELS[k]} stackId="rev" fill={REVENUE_ATTRIBUTION_COLORS[k]} />
                    ))}
                    <Bar dataKey="adRevenue" name="Ad Revenue" stackId="rev" fill="#94A3B8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Cumulative revenue */}
          {cumulativeData.length > 0 && (
            <div style={{ ...CARD, padding: 20 }}>
              <p style={LABEL}>Cumulative Total Revenue — {selectedFY}</p>
              <div style={{ height: 200, marginTop: 14 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cumulativeData}>
                    <XAxis dataKey="label" tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtRevK} tick={{ fill: "var(--text-3)", fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
                    <Tooltip content={<ChartTip />} />
                    <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: "10px", color: "var(--text-2)", paddingTop: 8 }} />
                    <Line type="monotone" dataKey="cumulative" name="Cumulative Rev" stroke="var(--accent)" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="weekly" name="Weekly Rev" stroke="var(--green)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Tab bar ────────────────────────────────────────────────────────────────────
type TabId = "summary" | "revenue" | "live" | "actuals" | "calendar" | "upload";

const TABS: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
  { id: "summary",  label: "Summary",          icon: <Table2 style={{ width: 13, height: 13 }} /> },
  { id: "revenue",  label: "Revenue Breakdown", icon: <BarChart2 style={{ width: 13, height: 13 }} /> },
  { id: "live",     label: "Live Estimate",     icon: <TrendingUp style={{ width: 13, height: 13 }} /> },
  { id: "actuals",  label: "Plan vs Actuals",   icon: <Calendar style={{ width: 13, height: 13 }} /> },
  { id: "calendar", label: "Content Calendar",  icon: <Calendar style={{ width: 13, height: 13 }} /> },
  { id: "upload",   label: "Manage Estimates",  icon: <Upload style={{ width: 13, height: 13 }} /> },
];

// ── Main component ─────────────────────────────────────────────────────────────
const STORAGE_KEY = "pvz2-forecast-vintages-v1";

async function serverLoad(): Promise<VintageStore | null> {
  try {
    const res = await fetch("/api/forecast-store", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json() as VintageStore;
    return Object.keys(data).length ? data : null;
  } catch { return null; }
}

async function serverSave(store: VintageStore): Promise<void> {
  try {
    await fetch("/api/forecast-store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(store),
    });
  } catch { /* non-critical */ }
}

export function ForecastModule() {
  const [tab, setTab] = useState<TabId>("upload");
  const [vintageStore, setVintageStore] = useState<VintageStore>({});
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [storageLoaded, setStorageLoaded] = useState(false);

  // Load from server first, fall back to localStorage on mount
  useEffect(() => {
    (async () => {
      let loaded: VintageStore | null = await serverLoad();
      if (!loaded) {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) loaded = JSON.parse(saved) as VintageStore;
        } catch { /* ignore */ }
      }
      if (loaded) {
        setVintageStore(loaded);
        const hasData = loaded.march || loaded.july || loaded.october || loaded.january;
        if (hasData) setTab("summary");
        // Migrate localStorage data to server if server was empty
        serverSave(loaded);
      }
      setStorageLoaded(true);
    })();
  }, []);

  // Save to server + localStorage whenever vintageStore changes (after initial load)
  useEffect(() => {
    if (!storageLoaded) return;
    serverSave(vintageStore);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(vintageStore)); } catch { /* ignore */ }
  }, [vintageStore, storageLoaded]);

  const primaryFile =
    vintageStore.march ?? vintageStore.july ?? vintageStore.october ?? vintageStore.january;

  const handleVintageUpload = useCallback((vintage: EstimateVintage, file: EAForecastFile) => {
    setVintageStore((prev) => ({ ...prev, [vintage]: file }));
    if (!primaryFile) setTab("summary");
  }, [primaryFile]);

  const handleVintageDelete = useCallback((vintage: EstimateVintage) => {
    setVintageStore((prev) => {
      const next = { ...prev };
      delete next[vintage];
      return next;
    });
  }, []);

  const handleFirstUpload = async (f: File) => {
    setParsing(true);
    setParseError(null);
    try {
      const buffer = await f.arrayBuffer();
      const vintage = detectVintageFromFilename(f.name);
      const result = parseEAWorkbook(buffer, f.name, vintage);
      if (result.error || !result.file) {
        setParseError(result.error ?? "Unknown error");
      } else {
        setVintageStore((prev) => ({ ...prev, [vintage]: result.file! }));
        setTab("summary");
      }
    } catch (e) {
      setParseError(String(e));
    } finally {
      setParsing(false);
    }
  };

  return (
    <DashboardLayout>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 32px", display: "flex", flexDirection: "column", gap: 24 }}>

        {/* Page header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-1)", margin: 0 }}>
              Forecast & Estimates
            </h1>
            <p style={{ fontSize: "12px", color: "var(--text-3)", marginTop: 4 }}>
              EA fiscal calendar · March → July → October → January vintages · Week starts Sunday
            </p>
          </div>

          {/* Vintage selector pills */}
          {primaryFile && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              {(["march", "july", "october", "january"] as EstimateVintage[]).map((v) => (
                <VintageBadge
                  key={v}
                  vintage={v}
                  active={!!vintageStore[v]}
                  hasData={!!vintageStore[v]}
                  onClick={() => setTab("upload")}
                />
              ))}
            </div>
          )}
        </div>

        {/* Empty state: no files uploaded yet */}
        {!primaryFile && !parsing && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, padding: "60px 0" }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: "var(--surface-2)", border: "1px solid var(--border)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <FileSpreadsheet style={{ width: 24, height: 24, color: "var(--text-3)" }} />
            </div>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontSize: "16px", fontWeight: 600, color: "var(--text-1)", margin: 0 }}>No estimates loaded</h2>
              <p style={{ fontSize: "12px", color: "var(--text-3)", marginTop: 6, maxWidth: 380 }}>
                Upload your March Estimate workbook to get started. The app expects Summary, Cforecast, and Dates sheets.
              </p>
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              {parseError && (
                <div style={{ ...CARD, padding: "10px 14px", marginBottom: 12, display: "flex", gap: 8, alignItems: "center", borderColor: "rgba(239,68,68,0.3)" }}>
                  <AlertCircle style={{ width: 14, height: 14, color: "var(--red)" }} />
                  <span style={{ fontSize: "12px", color: "var(--red-text)" }}>{parseError}</span>
                </div>
              )}
              <UploadZone onFile={handleFirstUpload} />
            </div>
          </div>
        )}

        {/* Parsing spinner */}
        {parsing && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "60px 0" }}>
            <RefreshCw style={{ width: 32, height: 32, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
            <p style={{ fontSize: "13px", color: "var(--text-2)" }}>Parsing workbook…</p>
          </div>
        )}

        {/* Main content with tabs */}
        {primaryFile && !parsing && (
          <>
            {/* File badge */}
            <div style={{
              ...CARD, padding: "10px 16px",
              display: "flex", gap: 12, alignItems: "center",
              background: "rgba(91,92,246,0.04)", borderColor: "rgba(91,92,246,0.2)",
            }}>
              <FileSpreadsheet style={{ width: 14, height: 14, color: "var(--accent)", flexShrink: 0 }} />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>
                {primaryFile.vintageLabel}
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-3)" }}>{primaryFile.fileName}</span>
              <div style={{ display: "flex", gap: 8, marginLeft: "auto", alignItems: "center" }}>
                <span style={{ fontSize: "11px", color: primaryFile.summaryRows.length === 0 ? "var(--red-text)" : "var(--text-3)" }}>
                  {primaryFile.summaryRows.length} metrics
                </span>
                <span style={{ fontSize: "11px", color: "var(--border-strong)" }}>·</span>
                <span style={{ fontSize: "11px", color: primaryFile.cforecastRows.length === 0 ? "var(--red-text)" : "var(--text-3)" }}>
                  {primaryFile.cforecastRows.length} daily rows
                </span>
                <span style={{ fontSize: "11px", color: "var(--border-strong)" }}>·</span>
                <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                  FYs: {primaryFile.fiscalYears.map((f) => f.label + (f.isEstimate ? "E" : "")).join(", ")}
                </span>
              </div>
            </div>

            {/* Tab bar */}
            <div style={{ display: "flex", gap: 1, borderBottom: "1px solid var(--border)" }}>
              {TABS.map((t) => {
                const isActive = tab === t.id;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)} style={{
                    padding: "8px 14px", background: "none", border: "none", cursor: "pointer",
                    fontSize: "12px", fontWeight: isActive ? 600 : 400,
                    color: isActive ? "var(--text-1)" : "var(--text-3)",
                    borderBottom: `2px solid ${isActive ? "var(--accent)" : "transparent"}`,
                    marginBottom: -1, display: "flex", alignItems: "center", gap: 5,
                    transition: "all 100ms",
                  }}>
                    {t.icon} {t.label}
                  </button>
                );
              })}
            </div>

            {/* Tab content */}
            <div>
              {tab === "summary"  && <SummaryTab file={primaryFile} />}
              {tab === "revenue"  && <RevenueTab file={primaryFile} />}
              {tab === "live"     && <LiveEstimateTab file={primaryFile} />}
              {tab === "actuals"  && <PlanActualsTab vintageStore={vintageStore} />}
              {tab === "calendar" && <CalendarTab file={primaryFile} />}
              {tab === "upload"   && <UploadTab vintageStore={vintageStore} onUpload={handleVintageUpload} onDelete={handleVintageDelete} />}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

