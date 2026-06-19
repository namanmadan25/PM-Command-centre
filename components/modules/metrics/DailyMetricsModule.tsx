"use client";

import React, { useMemo, useState, useCallback, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, CartesianGrid, ComposedChart,
} from "recharts";
import {
  TrendingUp, TrendingDown, Minus, RefreshCw, Wifi, WifiOff,
  Activity, DollarSign, Users, Download, Maximize2, X, Search,
} from "lucide-react";
import { useSnowflakeKPIs, type SnowflakeRow } from "@/hooks/useSnowflakeKPIs";
import { useSnowflakeRevAttrib } from "@/hooks/useSnowflakeRevAttrib";
import { useLTSSeries, useLTS, useLTSMaster, type LTSMasterRow } from "@/hooks/useLTS";

import { AdMetricsSection } from "@/components/modules/metrics/AdMetricsSection";
type RedashRow = SnowflakeRow;

function fmtVal(v: number, isRev: boolean, isPct = false): string {
  if (isPct) return `${(v * 100).toFixed(2)}%`;
  const big = Math.abs(v);
  if (isRev) {
    if (big >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
    if (big >= 1_000)     return `$${(v / 1_000).toFixed(2)}K`;
    return `$${v.toFixed(2)}`;
  }
  if (big >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (big >= 1_000)     return `${(v / 1_000).toFixed(2)}K`;
  return Math.round(v).toLocaleString();
}

function fmtPct(v: number) {
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}

function sortedDesc(rows: RedashRow[]): RedashRow[] {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date));
}

function wowDelta(rows: RedashRow[], col: string): number | null {
  const sorted = sortedDesc(rows);
  const latest = sorted[0];
  if (!latest) return null;
  const latestDate = new Date(latest.date);
  const prevDate = new Date(latestDate);
  prevDate.setDate(prevDate.getDate() - 7);
  const prevISO = prevDate.toISOString().slice(0, 10);
  const prevRow = rows.find(r => r.date === prevISO);
  if (!prevRow) return null;
  const cur  = latest.metrics[col]  ?? 0;
  const prev = prevRow.metrics[col] ?? 0;
  if (prev === 0) return null;
  return ((cur - prev) / prev) * 100;
}

function resolveCol(cols: string[], key: string): string | undefined {
  const lower = key.toLowerCase();
  return cols.find(c => c.toLowerCase() === lower)
      ?? cols.find(c => c.toLowerCase().includes(lower));
}

/** Compute 28-day rolling average for an array of values (indexed chronologically) */
function rolling28(values: number[]): (number | null)[] {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - 27), i + 1);
    if (window.length < 7) return null; // not enough data yet
    return window.reduce((s, v) => s + v, 0) / window.length;
  });
}

// ── KPI definitions ────────────────────────────────────────────────────────────

interface KPIDef {
  label: string;
  col: string;
  icon: React.ElementType;
  color: string;
  isRev: boolean;
  isPct: boolean;
  higherIsBetter: boolean;
}

const KPI_DEFS: KPIDef[] = [
  { label: "DAU",         col: "dau",        icon: Users,      color: "#5B5CF6", isRev: false, isPct: false, higherIsBetter: true },
  { label: "Installs",    col: "installs",   icon: Download,   color: "#34D399", isRev: false, isPct: false, higherIsBetter: true },
  { label: "Spenders",    col: "spenders",   icon: Users,      color: "#60A5FA", isRev: false, isPct: false, higherIsBetter: true },
  { label: "MTX Revenue", col: "mtx_revenue",icon: DollarSign, color: "#F59E0B", isRev: true,  isPct: false, higherIsBetter: true },
  { label: "MTX ARPU",    col: "mtx_arpu",   icon: Activity,   color: "#A78BFA", isRev: true,  isPct: false, higherIsBetter: true },
  { label: "Conversion",  col: "conversion", icon: TrendingUp, color: "#2DD4BF", isRev: false, isPct: true,  higherIsBetter: true },
];

// ── Category colours (stable across refreshes) ────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  "LT Offer":    "#5B5CF6",
  "RecPack":     "#34D399",
  "Baseline":    "#F59E0B",
  "LTS":         "#FB923C",
  "Blackmarket": "#60A5FA",
  "LT Crate":    "#A78BFA",
  "Vault":       "#94A3B8",
};
const FALLBACK_COLORS = ["#E879F9","#F43F5E","#14B8A6","#F97316","#84CC16","#06B6D4","#8B5CF6"];
function categoryColor(cat: string, idx: number): string {
  return CATEGORY_COLORS[cat] ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

// ── Shared styles ──────────────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  background: "var(--surface-1)",
  border: "1px solid var(--border)",
  borderRadius: 10,
};

const SECTION_LABEL: React.CSSProperties = {
  fontSize: "10px", fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10,
};

// ── Delta badge ────────────────────────────────────────────────────────────────

function DeltaBadge({ delta, higherIsBetter }: { delta: number | null; higherIsBetter: boolean }) {
  if (delta === null) {
    return <span style={{ fontSize: "10px", color: "var(--text-3)" }}>no prior week</span>;
  }
  const good  = higherIsBetter ? delta >= 0 : delta <= 0;
  const color = good ? "var(--green)" : "var(--red-text)";
  const bg    = good ? "rgba(52,211,153,0.10)" : "rgba(239,68,68,0.10)";
  const Icon  = Math.abs(delta) < 0.01 ? Minus : delta > 0 ? TrendingUp : TrendingDown;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3, fontSize: "10px",
      fontWeight: 600, color, background: bg, border: `1px solid ${color}40`,
      borderRadius: 999, padding: "2px 7px",
    }}>
      <Icon style={{ width: 9, height: 9 }} />
      {fmtPct(delta)} WoW
    </span>
  );
}

// ── Sparkline ──────────────────────────────────────────────────────────────────

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const pts = data.map((v, i) => ({ i, v }));
  const gradId = `sp-${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={pts} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5}
          fill={`url(#${gradId})`} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ── Date range helpers ─────────────────────────────────────────────────────────

const QUICK_RANGES = [
  { label: "7D",  days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "180D",days: 180 },
  { label: "365D",days: 365 },
];

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

interface DateRange { days: number | null; from: string; to: string; }
function defaultRange(): DateRange { return { days: 30, from: daysAgoISO(30), to: "" }; }

// ── DateRangeBar ───────────────────────────────────────────────────────────────

function DateRangeBar({
  range, onChange, latestDate,
}: {
  range: DateRange;
  onChange: (r: DateRange) => void;
  latestDate: string | null;
}) {
  const effTo = range.to || latestDate || "";   // resolved "to" for display
  const inputStyle: React.CSSProperties = {
    padding: "3px 8px", borderRadius: 5, fontSize: "11px",
    background: "var(--surface-2)", border: "1px solid var(--border)",
    color: "var(--text-1)", cursor: "pointer",
  };
  const qBtn = (days: number): React.CSSProperties => ({
    padding: "3px 9px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
    border: "1px solid",
    borderColor: range.days === days ? "var(--accent)" : "var(--border)",
    background:  range.days === days ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
    color:       range.days === days ? "var(--accent)" : "var(--text-2)",
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, marginRight: 2 }}>Range:</span>
      {QUICK_RANGES.map(q => (
        <button key={q.days} style={qBtn(q.days)} onClick={() =>
          onChange({ days: q.days, from: daysAgoISO(q.days), to: latestDate || "" })
        }>
          {q.label}
        </button>
      ))}
      <span style={{ fontSize: "10px", color: "var(--text-3)", margin: "0 2px" }}>or</span>
      <input type="date" value={range.from}
        max={effTo || undefined}
        onChange={e => onChange({ days: null, from: e.target.value, to: range.to })}
        style={inputStyle} />
      <span style={{ fontSize: "10px", color: "var(--text-3)" }}>→</span>
      <input type="date" value={effTo}
        min={range.from || undefined}
        max={latestDate || undefined}
        onChange={e => onChange({ days: null, from: range.from, to: e.target.value })}
        style={inputStyle} />
    </div>
  );
}

// ── Chart Modal ────────────────────────────────────────────────────────────────

function ChartModal({ title, color, children, onClose }: {
  title: string;
  color: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "var(--surface-1)", border: "1px solid var(--border)",
          borderRadius: 14, padding: "20px 24px", width: "min(92vw, 900px)",
          maxHeight: "85vh", overflow: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: color }} />
          <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1)", flex: 1 }}>{title}</p>
          <button onClick={onClose} style={{
            background: "var(--surface-3)", border: "1px solid var(--border)",
            borderRadius: 6, cursor: "pointer", padding: "4px 8px",
            color: "var(--text-2)", display: "flex", alignItems: "center",
          }}>
            <X style={{ width: 13, height: 13 }} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

// ── LTS Master Section ────────────────────────────────────────────────────────

type MasterSortKey = keyof LTSMasterRow;

function LTSMasterSection() {
  const { rows, loading, error } = useLTSMaster();
  const [sortKey,  setSortKey]  = useState<MasterSortKey>("START_DATE");
  const [sortDir,  setSortDir]  = useState<"asc" | "desc">("desc");
  const [search,   setSearch]   = useState("");

  const fmtNum = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(2)}M` : n >= 1_000 ? `${(n/1_000).toFixed(0)}K` : String(Math.round(n));
  const fmtRev = (n: number) => `$${n >= 1_000_000 ? (n/1_000_000).toFixed(2)+'M' : n >= 1_000 ? (n/1_000).toFixed(1)+'K' : n.toFixed(2)}`;
  const fmtPct = (n: number | null) => n == null ? "—" : `${Number(n).toFixed(1)}%`;

  const toggleSort = (key: MasterSortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const filtered = rows.filter(r =>
    !search || r.SERIES_ID.toLowerCase().includes(search.toLowerCase()) ||
    (r.CAR ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const sorted = [...filtered].sort((a, b) => {
    const va = a[sortKey], vb = b[sortKey];
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    const cmp = typeof va === "number" && typeof vb === "number"
      ? va - vb
      : String(va).localeCompare(String(vb));
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortIcon = ({ col }: { col: MasterSortKey }) => (
    <span style={{ marginLeft: 3, opacity: sortKey === col ? 1 : 0.35, fontSize: "9px" }}>
      {sortKey === col ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
    </span>
  );

  const TH = ({ col, label, align = "right" }: { col: MasterSortKey; label: string; align?: "left" | "right" }) => (
    <th
      onClick={() => toggleSort(col)}
      style={{
        padding: "6px 10px", textAlign: align, color: "var(--text-3)", fontWeight: 600,
        fontSize: "10px", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap",
        cursor: "pointer", userSelect: "none",
        background: sortKey === col ? "rgba(91,92,246,0.06)" : "transparent",
      }}
    >
      {label}<SortIcon col={col} />
    </th>
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>LTS Master Summary</p>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search series or car…"
          style={{
            fontSize: "12px", padding: "5px 10px", borderRadius: 6,
            border: "1px solid var(--border)", background: "var(--surface-2)",
            color: "var(--text-1)", outline: "none", width: 220,
          }}
        />
        {loading && <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Loading…</span>}
        {!loading && <span style={{ fontSize: "11px", color: "var(--text-3)" }}>{sorted.length} series</span>}
      </div>

      {error && (
        <div style={{ fontSize: "11px", color: "#F87171", padding: "8px 12px", background: "rgba(248,113,113,0.1)", borderRadius: 6, marginBottom: 10 }}>
          ⚠ {error}
        </div>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
          <thead>
            <tr>
              <TH col="SERIES_ID"              label="Series ID"        align="left" />
              <TH col="CAR"                    label="Car"              align="left" />
              <TH col="CLASS"                  label="Class"            align="left" />
              <TH col="LTS_TYPE"               label="Type"             align="left" />
              <TH col="START_DATE"             label="Start"            />
              <TH col="END_DATE"               label="End"              />
              <TH col="ELIGIBLE"               label="Eligible"         />
              <TH col="STARTED"                label="Started"          />
              <TH col="COMPLETED"              label="Completed"        />
              <TH col="PARTICIPATION_PCT"      label="Part %"           />
              <TH col="COMPLETION_PCT"         label="Compl %"          />
              <TH col="ORIGINAL_REVENUE"       label="Orig Rev"         />
              <TH col="ARPU"                   label="ARPU"             />
              <TH col="ARPC"                   label="ARPC"             />
              <TH col="FLASHBACK_REVENUE"      label="FB Rev"           />
              <TH col="TOTAL_REVENUE_ALL_RUNS" label="Total Rev"        />
              <TH col="LAST_RAN_IN_UPDATES"    label="Last FB In"       />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={17} style={{ padding: "24px", textAlign: "center", color: "var(--text-3)", fontSize: "12px" }}>Loading master summary…</td></tr>
            ) : sorted.length === 0 ? (
              <tr><td colSpan={17} style={{ padding: "24px", textAlign: "center", color: "var(--text-3)", fontSize: "12px" }}>No data</td></tr>
            ) : sorted.map((r, i) => {
              const partPct  = Number(r.PARTICIPATION_PCT);
              const compPct  = Number(r.COMPLETION_PCT);
              return (
                <tr key={`${r.SERIES_ID}-${r.CLASS}-${r.LTS_TYPE}-${i}`} style={{ borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <td style={{ padding: "6px 10px", color: "var(--text-1)", fontWeight: 600, whiteSpace: "nowrap" }}>{r.SERIES_ID}</td>
                  <td style={{ padding: "6px 10px", color: "var(--text-2)", whiteSpace: "nowrap" }}>{r.CAR ?? "—"}</td>
                  <td style={{ padding: "6px 10px", color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.CLASS ?? "—"}</td>
                  <td style={{ padding: "6px 10px", color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.LTS_TYPE ?? "—"}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.START_DATE ? String(r.START_DATE).slice(0, 10) : "—"}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.END_DATE ? String(r.END_DATE).slice(0, 10) : "—"}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{fmtNum(Number(r.ELIGIBLE))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{fmtNum(Number(r.STARTED))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{fmtNum(Number(r.COMPLETED))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 600,
                    color: partPct >= 15 ? "#34D399" : partPct >= 8 ? "#F59E0B" : "#F87171" }}>
                    {fmtPct(partPct)}
                  </td>
                  <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 600,
                    color: compPct >= 50 ? "#34D399" : compPct >= 25 ? "#F59E0B" : "#F87171" }}>
                    {fmtPct(compPct)}
                  </td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{fmtRev(Number(r.ORIGINAL_REVENUE))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)" }}>{fmtRev(Number(r.ARPU))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)" }}>{fmtRev(Number(r.ARPC))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)" }}>{r.FLASHBACK_REVENUE ? fmtRev(Number(r.FLASHBACK_REVENUE)) : "—"}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-1)", fontWeight: 600 }}>{fmtRev(Number(r.TOTAL_REVENUE_ALL_RUNS))}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.LAST_RAN_IN_UPDATES ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── LTS Summary Section ───────────────────────────────────────────────────────

const LTS_TOOLTIP_STYLE = {
  background: "var(--surface-2)", border: "1px solid var(--border)",
  borderRadius: 7, fontSize: "11px", color: "var(--text-1)",
};

function LTSSummarySection() {
  const { series, loading: seriesLoading, error: seriesError } = useLTSSeries();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { data, loading, error, refresh } = useLTS(selectedId);

  const filtered = search
    ? series.filter(s => s.toLowerCase().includes(search.toLowerCase()))
    : series;

  const fmtNum = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(2)}M` : n >= 1_000 ? `${(n/1_000).toFixed(0)}K` : String(Math.round(n));
  const fmtRev = (n: number) => `$${n >= 1_000_000 ? (n/1_000_000).toFixed(2)+'M' : n >= 1_000 ? (n/1_000).toFixed(1)+'K' : n.toFixed(2)}`;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>LTS Summary</p>

        {/* ── Searchable LTS dropdown ── */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setDropdownOpen(o => !o)}
            style={{
              display: "flex", alignItems: "center", gap: 7, padding: "5px 12px",
              borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)",
              color: "var(--text-1)", fontSize: "12px", fontWeight: 500, cursor: "pointer",
              minWidth: 220,
            }}
          >
            <Search style={{ width: 12, height: 12, color: "var(--text-3)", flexShrink: 0 }} />
            <span style={{ flex: 1, textAlign: "left" }}>
              {seriesLoading ? "Loading LTS series…" : selectedId ?? "Select LTS series…"}
            </span>
            <span style={{ fontSize: "10px", color: "var(--text-3)" }}>▾</span>
          </button>

          {dropdownOpen && !seriesLoading && (
            <div style={{
              position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 100,
              background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8,
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)", minWidth: 280, maxHeight: 320, overflow: "hidden",
              display: "flex", flexDirection: "column",
            }}>
              <div style={{ padding: "8px 10px", borderBottom: "1px solid var(--border)" }}>
                <input
                  autoFocus
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search series…"
                  style={{
                    width: "100%", padding: "5px 10px", borderRadius: 6, fontSize: "12px",
                    background: "var(--surface-3)", border: "1px solid var(--border)",
                    color: "var(--text-1)", outline: "none",
                  }}
                />
              </div>
              {seriesError && (
                <p style={{ fontSize: "11px", color: "var(--red-text)", padding: "8px 12px" }}>
                  ⚠ {seriesError}
                </p>
              )}
              <div style={{ overflowY: "auto", maxHeight: 260 }}>
                {filtered.length === 0 ? (
                  <p style={{ fontSize: "11px", color: "var(--text-3)", padding: "10px 14px" }}>No results</p>
                ) : filtered.map(s => (
                  <button key={s} onClick={() => { setSelectedId(s); setDropdownOpen(false); setSearch(""); }}
                    style={{
                      display: "block", width: "100%", textAlign: "left", padding: "7px 14px",
                      fontSize: "12px", background: s === selectedId ? "var(--accent)18" : "transparent",
                      color: s === selectedId ? "var(--accent)" : "var(--text-1)",
                      border: "none", cursor: "pointer", fontWeight: s === selectedId ? 600 : 400,
                    }}
                    onMouseEnter={e => { if (s !== selectedId) (e.currentTarget as HTMLElement).style.background = "var(--surface-3)"; }}
                    onMouseLeave={e => { if (s !== selectedId) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                  >{s}</button>
                ))}
              </div>
            </div>
          )}
        </div>

        {selectedId && (
          <button onClick={refresh} style={{
            display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 6,
            background: "var(--surface-2)", border: "1px solid var(--border)", cursor: "pointer",
            color: "var(--text-2)", fontSize: "11px",
          }}>
            <RefreshCw style={{ width: 10, height: 10, animation: loading ? "spin 1s linear infinite" : "none" }} />
            Refresh
          </button>
        )}
      </div>

      {!selectedId && (
        <div style={{ ...CARD, padding: 32, textAlign: "center" }}>
          <Search style={{ width: 28, height: 28, color: "var(--text-3)", marginBottom: 10 }} />
          <p style={{ fontSize: "13px", color: "var(--text-2)", fontWeight: 600, marginBottom: 4 }}>Select an LTS series</p>
          <p style={{ fontSize: "11px", color: "var(--text-3)" }}>Use the dropdown above to pick a series and view its analytics</p>
        </div>
      )}

      {selectedId && loading && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ ...CARD, padding: 14, height: 72, animation: "pulse 1.5s ease-in-out infinite" }} />)}
        </div>
      )}

      {selectedId && error && (
        <div style={{ ...CARD, padding: 16, color: "var(--red-text)", fontSize: "12px" }}>
          ⚠ {error}
        </div>
      )}

      {selectedId && data && !loading && (
        <>
          {/* KPI summary cards */}
          {data.summary && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10, marginBottom: 14 }}>
              {[
                { label: "Started",          value: fmtNum(Number(data.summary.STARTED)),              color: "#60A5FA" },
                { label: "Completed",        value: fmtNum(Number(data.summary.COMPLETED)),            color: "#34D399" },
                { label: "Completion Rate",  value: `${Number(data.summary.COMPLETION_RATE_PCT).toFixed(1)}%`, color: "#A78BFA" },
                { label: "Total Revenue",    value: fmtRev(Number(data.summary.REVENUE)),              color: "#F59E0B" },
                { label: "ARPU",             value: `$${Number(data.summary.ARPU).toFixed(4)}`,        color: "#FB923C" },
                { label: "ARPC",             value: `$${Number(data.summary.ARPC).toFixed(4)}`,        color: "#F472B6" },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ ...CARD, padding: 14 }}>
                  <p style={{ fontSize: "9px", fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{label}</p>
                  <p style={{ fontSize: "17px", fontWeight: 700, color, letterSpacing: "-0.02em", lineHeight: 1 }}>{value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Charts row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            {/* Race Pass Rate + Retention per event */}
            <div style={{ ...CARD, padding: "14px 16px" }}>
              <p style={{ ...SECTION_LABEL, marginBottom: 12 }}>Race Pass Rate & Retention per Event</p>
              {data.events.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)" }}>No event data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={data.events.map((e, i) => ({
                    event: `E${i+1}`,
                    passRate: Math.round(Number(e.RACE_PASS_RATE) * 100),
                    retention: Math.round(Number(e.RETENTION) * 100),
                  }))} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="event" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor(data.events.length / 8)} />
                    <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} domain={[0, 100]} />
                    <Tooltip contentStyle={LTS_TOOLTIP_STYLE} formatter={(v: number, name: string) => [`${v}%`, name]} />
                    <Line type="monotone" dataKey="passRate" stroke="#60A5FA" strokeWidth={2} dot={false} name="Race Pass Rate" />
                    <Line type="monotone" dataKey="retention" stroke="#34D399" strokeWidth={2} dot={false} name="Retention" />
                  </LineChart>
                </ResponsiveContainer>
              )}
              <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
                {[["Race Pass Rate","#60A5FA"],["Retention","#34D399"]].map(([l,c])=>(
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{ width: 10, height: 2, background: c, borderRadius: 1 }} />
                    <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily participation */}
            <div style={{ ...CARD, padding: "14px 16px" }}>
              <p style={{ ...SECTION_LABEL, marginBottom: 12 }}>Daily Participants</p>
              {data.participation.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)" }}>No participation data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={data.participation.map(r => ({
                    date: String(r.EVENT_DATE).slice(5),
                    participants: Number(r.PARTICIPANTS),
                  }))} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="lts-part-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#A78BFA" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor(data.participation.length / 6)} />
                    <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => fmtNum(v)} />
                    <Tooltip contentStyle={LTS_TOOLTIP_STYLE} formatter={(v: number) => [fmtNum(v), "Participants"]} />
                    <Area type="monotone" dataKey="participants" stroke="#A78BFA" fill="url(#lts-part-grad)" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* All Runs per Event (Original + Flashbacks) — table only */}
          {(data.allRuns.length > 0 || data.revenue.length > 0) && (
            <div style={{ ...CARD, padding: "14px 16px", marginBottom: 14 }}>
              <p style={{ ...SECTION_LABEL, marginBottom: 12 }}>All Runs — Original + Flashbacks</p>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                  <thead>
                    <tr>
                      {["Series ID","Participants","Total Runs","Completers","Completion %","Revenue","Transactions","Avg Rev / Txn"].map(h => (
                        <th key={h} style={{
                          padding: "6px 10px", textAlign: h === "Series ID" ? "left" : "right",
                          color: "var(--text-3)", fontWeight: 600, fontSize: "10px",
                          borderBottom: "1px solid var(--border)", whiteSpace: "nowrap",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      // Merge allRuns + revenue by SERIES_ID
                      const revMap = new Map(data.revenue.map(r => [r.SERIES_ID, r]));
                      const allIds = Array.from(new Set([
                        ...data.allRuns.map(r => r.SERIES_ID),
                        ...data.revenue.map(r => r.SERIES_ID),
                      ])).sort();
                      const allRunsMap = new Map(data.allRuns.map(r => [r.SERIES_ID, r]));
                      return allIds.map(sid => {
                        const ar  = allRunsMap.get(sid);
                        const rev = revMap.get(sid);
                        const compPct = ar ? Number(ar.COMPLETION_RATE_PCT) : 0;
                        return (
                          <tr key={sid} style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "6px 10px", color: "var(--text-1)", fontWeight: 600, whiteSpace: "nowrap" }}>{sid}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{ar ? fmtNum(Number(ar.PARTICIPANTS)) : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{ar ? fmtNum(Number(ar.N_RACE)) : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{ar ? fmtNum(Number(ar.COMPLETERS)) : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 600, color: compPct >= 50 ? "#34D399" : compPct >= 25 ? "#F59E0B" : "#F87171" }}>{ar ? `${compPct}%` : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{rev ? fmtRev(Number(rev.REVENUE)) : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-2)" }}>{rev ? fmtNum(Number(rev.N_TRANSACTIONS)) : "—"}</td>
                            <td style={{ padding: "6px 10px", textAlign: "right", color: "var(--text-3)" }}>{rev ? fmtRev(Number(rev.AVG_REV_PER_TXN)) : "—"}</td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
                {data.allRuns.length === 0 && data.revenue.length === 0 && (
                  <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 8 }}>No all-runs data available</p>
                )}
              </div>
            </div>
          )}

          {/* Revenue attribution per event */}
          {data.events.length > 0 && (
            <div style={{ ...CARD, padding: "14px 16px", marginBottom: 14 }}>
              <p style={{ ...SECTION_LABEL, marginBottom: 12 }}>Revenue per Event</p>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.events.map((e, i) => ({
                  event: `E${i+1}`,
                  revenue: Number(e.REVENUE),
                  arpu: Number(e.ARPU),
                }))} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="event" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor(data.events.length / 10)} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => fmtRev(v)} />
                  <Tooltip contentStyle={LTS_TOOLTIP_STYLE} formatter={(v: number, name: string) => [name === "revenue" ? fmtRev(v) : `$${v.toFixed(4)}`, name === "revenue" ? "Revenue" : "ARPU"]} />
                  <Bar dataKey="revenue" fill="#F59E0B" radius={[3,3,0,0]} name="revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Revenue attribution by run (from REVENUE_ATTRIBUTION) */}
          {data.revenue.length > 0 && (
            <div style={{ ...CARD, padding: "14px 16px" }}>
              <p style={{ ...SECTION_LABEL, marginBottom: 12 }}>Revenue Attribution by Run</p>
              <ResponsiveContainer width="100%" height={Math.max(140, data.revenue.length * 28)}>
                <BarChart data={data.revenue.map(r => ({
                  name: String(r.SERIES_ID).replace(selectedId ?? "", "").replace(/_/g, " ").trim() || "Main",
                  revenue: Number(r.REVENUE),
                }))} layout="vertical" margin={{ top: 4, right: 60, left: 80, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => fmtRev(v)} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "var(--text-2)" }} tickLine={false} axisLine={false} width={75} />
                  <Tooltip contentStyle={LTS_TOOLTIP_STYLE} formatter={(v: number) => [fmtRev(v), "Revenue"]} />
                  <Bar dataKey="revenue" fill="#FB923C" radius={[0,3,3,0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type MetricsTab = "kpis" | "revenue" | "lts" | "lts-master" | "ad-metrics";

const TABS: { id: MetricsTab; label: string }[] = [
  { id: "kpis",       label: "KPI Overview" },
  { id: "revenue",    label: "Revenue Attribution" },
  { id: "lts",        label: "LTS Summary" },
  { id: "lts-master", label: "LTS Master" },
  { id: "ad-metrics", label: "Ad Metrics" },
];

export function DailyMetricsModule() {
  const { rows, columns: cols, loading, error, refresh, lastFetchedAt } = useSnowflakeKPIs();
  const { rows: raRows, dates: raDates, loading: raLoading, refresh: raRefresh, lastFetchedAt: raLastFetchedAt } = useSnowflakeRevAttrib();

  const [activeTab, setActiveTab] = useState<MetricsTab>("kpis");
  const [revSort,   setRevSort]   = useState<"revenue" | "category">("revenue");
  const [selDate,    setSelDate]    = useState<string>("");
  const [kpiRange,   setKpiRange]   = useState<DateRange>(defaultRange);
  const [raRange,    setRaRange]    = useState<DateRange>(defaultRange);
  const [raWowWeeks, setRaWowWeeks] = useState<number>(2);
  const [enlarged,   setEnlarged]   = useState<string | null>(null);
  const closeModal = useCallback(() => setEnlarged(null), []);

  const resolvedKPIs = useMemo(
    () => KPI_DEFS.map(k => ({ ...k, resolvedCol: resolveCol(cols, k.col) })),
    [cols]
  );

  const sorted     = useMemo(() => sortedDesc(rows), [rows]);
  const latestRow  = sorted[0] ?? null;
  const latestDate = latestRow?.date ?? null;
  const hasData    = rows.length > 0;

  // Once KPI / RA data loads, seed the "to" date to the last processed date
  // so the date picker always shows a value instead of blank.
  useEffect(() => {
    if (latestDate) setKpiRange(r => r.to ? r : { ...r, to: latestDate });
  }, [latestDate]);

  const latestRaDate  = raDates[0] ?? "";
  useEffect(() => {
    if (latestRaDate) setRaRange(r => r.to ? r : { ...r, to: latestRaDate });
  }, [latestRaDate]);
  const rollingAvgs = useMemo(() => {
    const asc = [...sorted].reverse(); // ascending
    const map: Record<string, (number | null)[]> = {};
    for (const k of KPI_DEFS) {
      const col = resolveCol(cols, k.col);
      if (!col) continue;
      const vals = asc.map(r => k.isPct
        ? (r.metrics[col] ?? 0) * 100
        : (r.metrics[col] ?? 0)
      );
      map[k.col] = rolling28(vals);
    }
    // keyed by date for easy lookup
    const byDate: Record<string, Record<string, number | null>> = {};
    asc.forEach((r, i) => {
      byDate[r.date] = {};
      for (const k of KPI_DEFS) {
        byDate[r.date][k.col] = map[k.col]?.[i] ?? null;
      }
    });
    return byDate;
  }, [sorted, cols]);

  // Filter rows by KPI date range
  const kpiFiltered = useMemo(() => {
    const effTo   = kpiRange.to   || latestDate || "";
    const effFrom = kpiRange.from || "";
    return sorted
      .filter(r => (!effFrom || r.date >= effFrom) && (!effTo || r.date <= effTo))
      .reverse(); // asc for charts
  }, [sorted, kpiRange, latestDate]);

  // Revenue attribution — "as of" card: latest available date
  const effectiveDate = selDate || latestRaDate;
  const attribForDate = useMemo(
    () => raRows.filter(r => r.date === effectiveDate),
    [raRows, effectiveDate]
  );
  const sortedAttrib = useMemo(() => {
    const withColor = attribForDate.map((r, i) => ({
      category: r.category, revenue: r.grossRevenue, net: r.netRevenue,
      color: categoryColor(r.category, i),
    }));
    return revSort === "revenue"
      ? [...withColor].sort((a, b) => b.revenue - a.revenue)
      : [...withColor].sort((a, b) => a.category.localeCompare(b.category));
  }, [attribForDate, revSort]);
  const revTotal = sortedAttrib.reduce((s, r) => s + r.revenue, 0);

  // Revenue attribution stacked chart — filter by raRange
  const allCategories = useMemo(
    () => [...new Set(raRows.map(r => r.category))].sort(),
    [raRows]
  );
  const raChartData = useMemo(() => {
    const effTo   = raRange.to   || latestRaDate || "";
    const effFrom = raRange.from || "";
    const filtered = raRows.filter(r =>
      (!effFrom || r.date >= effFrom) && (!effTo || r.date <= effTo)
    );
    // Group by date
    const byDate: Record<string, Record<string, number>> = {};
    for (const r of filtered) {
      if (!byDate[r.date]) byDate[r.date] = {};
      byDate[r.date][r.category] = (byDate[r.date][r.category] ?? 0) + r.grossRevenue;
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, cats]) => ({ date: date.slice(5), ...cats }));
  }, [raRows, raRange, latestRaDate]);

  // ── Revenue Attribution — Week-on-Week table ─────────────────────────────
  const raWoWData = useMemo(() => {
    // Sun-Sat week: find the Sunday on or before dateStr
    const getSun = (dateStr: string): string | null => {
      if (!dateStr || dateStr.length < 10) return null;
      const clean = dateStr.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
      const d = new Date(clean + "T00:00:00Z");
      if (isNaN(d.getTime())) return null;
      d.setUTCDate(d.getUTCDate() - d.getUTCDay()); // Sunday = 0 so diff = -day
      return d.toISOString().slice(0, 10);
    };
    const map: Record<string, Record<string, number>> = {};
    for (const r of raRows) {
      const w = getSun(r.date);
      if (!w) continue;
      if (!map[w]) map[w] = {};
      map[w][r.category] = (map[w][r.category] ?? 0) + r.grossRevenue;
    }
    const allWeeks = Object.keys(map).sort((a, b) => b.localeCompare(a));
    const cats  = [...new Set(raRows.map(r => r.category))].sort();
    return { allWeeks, cats, map };
  }, [raRows]);

  const tooltipStyle: React.CSSProperties = {
    background: "var(--surface-2)", border: "1px solid var(--border)",
    borderRadius: 8, fontSize: "11px", color: "var(--text-1)",
  };

  const expandBtnStyle: React.CSSProperties = {
    background: "transparent", border: "1px solid var(--border)",
    borderRadius: 4, cursor: "pointer", padding: "3px 5px",
    color: "var(--text-3)", display: "flex", alignItems: "center", lineHeight: 0,
  };

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
    border: "1px solid",
    borderColor: active ? "var(--accent)"   : "var(--border)",
    background:  active ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
    color:       active ? "var(--accent)"   : "var(--text-2)",
  });

  // ── Tab nav style helpers ──────────────────────────────────────────────────
  const tabStyle = (id: MetricsTab): React.CSSProperties => ({
    padding: "7px 16px", fontSize: "12px", fontWeight: 600, cursor: "pointer",
    border: "1px solid",
    borderColor: activeTab === id ? "var(--accent)" : "var(--border)",
    borderRadius: 7,
    background:  activeTab === id ? "rgba(91,92,246,0.14)" : "var(--surface-2)",
    color:       activeTab === id ? "var(--accent)" : "var(--text-2)",
    transition: "all 0.15s",
  });

  return (
    <DashboardLayout title="Daily Metrics" subtitle="KPIs · Revenue Attribution · LTS Events · Ad Metrics">
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>

        {/* Tab-aware status bar */}
        {(activeTab === "kpis") && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {loading ? (
              <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
            ) : error ? (
              <WifiOff style={{ width: 11, height: 11, color: "var(--red-text)" }} />
            ) : hasData ? (
              <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
            ) : (
              <WifiOff style={{ width: 11, height: 11, color: "var(--amber)" }} />
            )}
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
              {loading ? "Fetching KPI data from Snowflake…"
                : error ? `Error: ${error}`
                : hasData ? `${rows.length} days loaded · last day: ${latestDate} · fetched ${lastFetchedAt ? new Date(lastFetchedAt).toLocaleTimeString() : ""} · WoW vs 7 days prior`
                : "No data returned from Snowflake"}
            </span>
            <button onClick={refresh} disabled={loading} style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 5,
              padding: "4px 10px", borderRadius: 6, cursor: loading ? "not-allowed" : "pointer",
              background: "var(--surface-2)", border: "1px solid var(--border)",
              color: loading ? "var(--text-3)" : "var(--text-2)", fontSize: "11px",
              opacity: loading ? 0.5 : 1,
            }}>
              <RefreshCw style={{ width: 10, height: 10, animation: loading ? "spin 1s linear infinite" : "none" }} />
              Refresh KPIs
            </button>
          </div>
        )}
        {(activeTab === "revenue") && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {raLoading
              ? <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
              : <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
            }
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
              {raLoading ? "Fetching revenue attribution from Snowflake…"
                : raDates.length > 0 ? `${raDates.length} dates loaded · latest: ${raDates[0]} · fetched ${raLastFetchedAt ? new Date(raLastFetchedAt).toLocaleTimeString() : ""}`
                : "No revenue data"}
            </span>
            <button onClick={raRefresh} disabled={raLoading} style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 5,
              padding: "4px 10px", borderRadius: 6, cursor: raLoading ? "not-allowed" : "pointer",
              background: "var(--surface-2)", border: "1px solid var(--border)",
              color: raLoading ? "var(--text-3)" : "var(--text-2)", fontSize: "11px",
              opacity: raLoading ? 0.5 : 1,
            }}>
              <RefreshCw style={{ width: 10, height: 10, animation: raLoading ? "spin 1s linear infinite" : "none" }} />
              Refresh Revenue
            </button>
          </div>
        )}
        {(activeTab === "lts" || activeTab === "lts-master") && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
              LTS data is cached from initial load — data stays fresh as you switch tabs.
              {activeTab === "lts" ? " Select a series to refresh its detail data." : ""}
            </span>
          </div>
        )}

        {/* ══ Tab Navigation ══ */}
        <div style={{ display: "flex", gap: 6, borderBottom: "1px solid var(--border)", paddingBottom: 14 }}>
          {TABS.map(t => (
            <button key={t.id} style={tabStyle(t.id)} onClick={() => setActiveTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {/* ══ KPI Overview Tab ══ */}
        {activeTab === "kpis" && <>
        {/* ══ KPI Header Cards ══ */}
        <div>
          <p style={SECTION_LABEL}>
            Last Day — {latestDate ?? "No data"} &nbsp;·&nbsp; WoW %
          </p>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, 1fr)",
            gap: 10,
          }}>
            {resolvedKPIs.map(k => {
              const val   = k.resolvedCol && latestRow ? (latestRow.metrics[k.resolvedCol] ?? null) : null;
              const delta = k.resolvedCol ? wowDelta(rows, k.resolvedCol) : null;
              const Icon  = k.icon;
              return (
                <div key={k.label} style={{ ...CARD, padding: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: 7, background: `${k.color}18`,
                      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}>
                      <Icon style={{ width: 13, height: 13, color: k.color }} />
                    </div>
                    <span style={{
                      fontSize: "9px", fontWeight: 700, color: "var(--text-3)",
                      textTransform: "uppercase", letterSpacing: "0.07em", lineHeight: 1.2,
                    }}>
                      {k.label}
                    </span>
                  </div>

                  <p style={{
                    fontSize: "19px", fontWeight: 700, color: k.color,
                    letterSpacing: "-0.02em", lineHeight: 1, marginBottom: 6,
                  }}>
                    {loading ? "…" : val !== null ? fmtVal(val, k.isRev, k.isPct) : "—"}
                  </p>

                  <DeltaBadge delta={delta} higherIsBetter={k.higherIsBetter} />

                  <div style={{ marginTop: 8 }}>
                    <Sparkline
                      data={k.resolvedCol ? kpiFiltered.map(r => r.metrics[k.resolvedCol!] ?? 0) : [0]}
                      color={k.color}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══ KPI Trend Charts ══ */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
            <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>KPI Trends</p>
            <DateRangeBar range={kpiRange} onChange={setKpiRange} latestDate={latestDate} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {resolvedKPIs.filter(k => k.resolvedCol).map(k => {
              const chartData = kpiFiltered.map(r => ({
                date: r.date.slice(5),
                value: k.isPct
                  ? (r.metrics[k.resolvedCol!] ?? 0) * 100
                  : (r.metrics[k.resolvedCol!] ?? 0),
                avg28: rollingAvgs[r.date]?.[k.col] ?? null,
              }));
              return (
                <div key={k.label} style={{ ...CARD, padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: k.color, flexShrink: 0 }} />
                    <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>{k.label}</p>
                    <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                      <DeltaBadge delta={wowDelta(rows, k.resolvedCol!)} higherIsBetter={k.higherIsBetter} />
                      <button onClick={() => setEnlarged(k.col)} title="Enlarge" style={expandBtnStyle}>
                        <Maximize2 style={{ width: 10, height: 10 }} />
                      </button>
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={120}>
                    <ComposedChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id={`tr-${k.col}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={k.color} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={k.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: "var(--text-3)" }}
                        tickLine={false} axisLine={false}
                        interval={Math.max(1, Math.floor(chartData.length / 6) - 1)} />
                      <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                        tickFormatter={v =>
                          k.isPct
                            ? `${v.toFixed(2)}%`
                            : k.isRev
                              ? v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`
                              : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)
                        } />
                      <Tooltip contentStyle={tooltipStyle}
                        formatter={(v: number, name: string) => [
                          fmtVal(v, k.isRev, k.isPct),
                          name === "avg28" ? "28D Avg" : k.label,
                        ]} />
                      <Area type="monotone" dataKey="value" stroke={k.color} strokeWidth={2}
                        fill={`url(#tr-${k.col})`} dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="avg28" stroke="rgba(255,255,255,0.5)"
                        strokeWidth={1.5} strokeDasharray="4 3"
                        dot={false} isAnimationActive={false} connectNulls={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                  {/* Mini legend */}
                  <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 12, height: 2, background: k.color, borderRadius: 1, display: "inline-block" }} />
                      <span style={{ fontSize: "9px", color: "var(--text-3)" }}>Daily</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 12, height: 0, borderTop: "1.5px dashed rgba(255,255,255,0.5)", display: "inline-block" }} />
                      <span style={{ fontSize: "9px", color: "var(--text-3)" }}>28D Avg</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {!loading && !hasData && (
              <div style={{ ...CARD, padding: 24, gridColumn: "1 / -1", textAlign: "center" }}>
                <WifiOff style={{ width: 24, height: 24, color: "var(--text-3)", margin: "0 auto 8px" }} />
                <p style={{ fontSize: "12px", color: "var(--text-2)", fontWeight: 600 }}>No data from Snowflake</p>
                <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 4 }}>
                  Check that Snowflake credentials are set in{" "}
                  <code style={{ background: "var(--surface-3)", padding: "1px 5px", borderRadius: 4 }}>.env.local</code>
                  {" "}and the DAILY_KPI table is accessible.
                </p>
              </div>
            )}
          </div>
        </div>
        </> /* end KPI Overview tab */}

        {/* ══ Revenue Attribution Tab ══ */}
        {activeTab === "revenue" && <>
        {/* ══ Revenue Attribution ══ */}
        <div>
          {/* Section header */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
            <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Revenue Attribution</p>
            {raLoading && <span style={{ fontSize: "10px", color: "var(--text-3)" }}>Loading…</span>}
          </div>

          {/* "As of" snapshot — date selector + horizontal bar + table */}
          <div style={{ ...CARD, padding: "16px 18px", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>
                Snapshot as of
              </p>
              <select
                value={selDate || latestRaDate}
                onChange={e => setSelDate(e.target.value)}
                style={{
                  padding: "3px 8px", borderRadius: 5, fontSize: "11px",
                  background: "var(--surface-2)", border: "1px solid var(--border)",
                  color: "var(--text-1)", cursor: "pointer",
                }}
              >
                {raDates.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                Total: <span style={{ color: "var(--accent)", fontWeight: 700 }}>
                  {revTotal >= 1_000_000 ? `$${(revTotal / 1_000_000).toFixed(2)}M` : `$${(revTotal / 1_000).toFixed(2)}K`}
                </span>
              </span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                <button style={btnStyle(revSort === "revenue")}  onClick={() => setRevSort("revenue")}>By Revenue</button>
                <button style={btnStyle(revSort === "category")} onClick={() => setRevSort("category")}>A–Z</button>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14 }}>
              {/* Horizontal bar chart */}
              <ResponsiveContainer width="100%" height={Math.max(160, sortedAttrib.length * 38)}>
                <BarChart data={sortedAttrib} layout="vertical"
                  margin={{ top: 0, right: 60, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 9, fill: "var(--text-3)" }}
                    tickLine={false} axisLine={false}
                    tickFormatter={v => v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="category"
                    tick={{ fontSize: 11, fill: "var(--text-2)" }}
                    tickLine={false} axisLine={false} width={88} />
                  <Tooltip contentStyle={tooltipStyle}
                    formatter={(v: number) => [
                      v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : `$${(v / 1000).toFixed(2)}K`, "Gross Revenue"
                    ]} />
                  <Bar dataKey="revenue" radius={[0, 4, 4, 0]} label={{
                    position: "right",
                    formatter: (v: number) => v > 0
                      ? v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : `$${(v / 1000).toFixed(2)}K`
                      : "—",
                    style: { fontSize: 10, fill: "var(--text-3)" },
                  }}>
                    {sortedAttrib.map(d => <Cell key={d.category} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              {/* Breakdown table */}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", alignSelf: "start" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["Category", "Revenue", "Share"].map((h, i) => (
                      <th key={h} style={{
                        textAlign: i === 0 ? "left" : "right",
                        fontSize: "10px", fontWeight: 700, color: "var(--text-3)",
                        textTransform: "uppercase", letterSpacing: "0.06em", paddingBottom: 8,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedAttrib.map((row, i) => {
                    const pct = revTotal > 0 ? (row.revenue / revTotal) * 100 : 0;
                    return (
                      <tr key={row.category} style={{ background: i % 2 === 1 ? "var(--surface-2)" : "transparent" }}>
                        <td style={{ padding: "8px 4px 8px 0" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <span style={{ width: 8, height: 8, borderRadius: 2, background: row.color, flexShrink: 0 }} />
                            <span style={{ color: "var(--text-1)", fontSize: "11px" }}>{row.category}</span>
                          </div>
                        </td>
                        <td style={{ padding: "8px 4px", textAlign: "right", color: "var(--text-1)", fontVariantNumeric: "tabular-nums", fontWeight: 600, fontSize: "11px" }}>
                          {row.revenue > 0 ? (row.revenue >= 1_000_000 ? `$${(row.revenue / 1_000_000).toFixed(2)}M` : `$${(row.revenue / 1_000).toFixed(2)}K`) : "—"}
                        </td>
                        <td style={{ padding: "8px 0 8px 6px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, justifyContent: "flex-end" }}>
                            <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--surface-3)", overflow: "hidden" }}>
                              <div style={{ width: `${pct}%`, height: "100%", background: row.color, borderRadius: 2 }} />
                            </div>
                            <span style={{ fontSize: "10px", color: "var(--text-3)", minWidth: 34, textAlign: "right" }}>{pct.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: "8px 4px 4px 0", fontWeight: 700, color: "var(--text-1)", fontSize: "11px" }}>Total</td>
                    <td style={{ padding: "8px 4px 4px", textAlign: "right", fontWeight: 700, color: "var(--accent)", fontVariantNumeric: "tabular-nums", fontSize: "11px" }}>
                      {revTotal >= 1_000_000 ? `$${(revTotal / 1_000_000).toFixed(2)}M` : `$${(revTotal / 1_000).toFixed(2)}K`}
                    </td>
                    <td style={{ padding: "8px 0 4px 6px", textAlign: "right", fontSize: "10px", color: "var(--text-3)" }}>100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Stacked trend chart over date range */}
          <div style={{ ...CARD, padding: "16px 18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>Revenue Trend by Category</p>
              <DateRangeBar range={raRange} onChange={setRaRange} latestDate={latestRaDate || null} />
              <button onClick={() => setEnlarged("ra-trend")} title="Enlarge" style={{ ...expandBtnStyle, marginLeft: "auto" }}>
                <Maximize2 style={{ width: 11, height: 11 }} />
              </button>
            </div>
            {raChartData.length === 0 ? (
              <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "24px 0" }}>No data for selected range</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={raChartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "var(--text-3)" }}
                    tickLine={false} axisLine={false}
                    interval={Math.max(0, Math.floor(raChartData.length / 8) - 1)} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                    tickFormatter={v => v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`} />
                  <Tooltip contentStyle={tooltipStyle}
                    formatter={(v: number, name: string) => [
                      v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : `$${(v / 1000).toFixed(2)}K`, name
                    ]} />
                  {allCategories.map((cat, i) => (
                    <Bar key={cat} dataKey={cat} stackId="a"
                      fill={categoryColor(cat, i)}
                      radius={i === allCategories.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
                      isAnimationActive={false} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
            {/* Legend */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 10 }}>
              {allCategories.map((cat, i) => (
                <div key={cat} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: categoryColor(cat, i), flexShrink: 0 }} />
                  <span style={{ fontSize: "10px", color: "var(--text-2)" }}>{cat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Week-on-Week Comparison Table ── */}
          <div style={{ ...CARD, padding: "16px 18px", marginTop: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>
                Week-on-Week Revenue by Category
              </p>
              <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Show</span>
              {[2, 4, 6, 8].map(n => (
                <button key={n} onClick={() => setRaWowWeeks(n)}
                  style={{ padding: "2px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
                    borderColor: raWowWeeks === n ? "var(--accent)" : "var(--border)",
                    background: raWowWeeks === n ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
                    color: raWowWeeks === n ? "var(--accent)" : "var(--text-2)" }}>
                  {n}W
                </button>
              ))}
            </div>
            {(() => {
              const weeks = raWoWData.allWeeks.slice(0, raWowWeeks).reverse();
              const fmtWeek = (sun: string) => {
                const s = new Date(sun + "T00:00:00Z");
                const e = new Date(sun + "T00:00:00Z");
                e.setUTCDate(e.getUTCDate() + 6);
                const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
                return `${fmt(s)}–${fmt(e)}`;
              };
              if (weeks.length === 0) return (
                <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "24px 0" }}>
                  {raRows.length === 0 ? "Loading data…" : "Not enough data to build weekly buckets"}
                </p>
              );
              return (
                <>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", whiteSpace: "nowrap" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid var(--border)" }}>
                        <th style={{ textAlign: "left", fontWeight: 700, fontSize: "10px", color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", padding: "0 12px 8px 0", minWidth: 130 }}>
                          Category
                        </th>
                        {weeks.map(w => (
                          <th key={w} style={{ textAlign: "right", fontWeight: 700, fontSize: "10px", color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", padding: "0 0 8px 12px", minWidth: 130 }}>
                            {fmtWeek(w)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {raWoWData.cats.map((cat, ci) => (
                        <tr key={cat} style={{ background: ci % 2 === 1 ? "var(--surface-2)" : "transparent", borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "7px 12px 7px 0", fontWeight: 600, color: "var(--text-1)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                              <span style={{ width: 8, height: 8, borderRadius: 2, background: categoryColor(cat, ci), flexShrink: 0 }} />
                              {cat}
                            </div>
                          </td>
                          {weeks.map((w, wi) => {
                            const val  = raWoWData.map[w]?.[cat] ?? 0;
                            const prev = wi > 0 ? (raWoWData.map[weeks[wi - 1]]?.[cat] ?? 0) : null;
                            const pct  = prev !== null && prev > 0 ? ((val - prev) / prev) * 100 : null;
                            const isUp = pct !== null && pct > 0;
                            const isDn = pct !== null && pct < 0;
                            return (
                              <td key={w} style={{ padding: "7px 0 7px 12px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                                  <span style={{ fontWeight: 600, color: val > 0 ? "var(--text-1)" : "var(--text-3)" }}>
                                    {val >= 1_000_000 ? `$${(val / 1_000_000).toFixed(2)}M` : val >= 1_000 ? `$${(val / 1_000).toFixed(1)}K` : val > 0 ? `$${val.toFixed(0)}` : "—"}
                                  </span>
                                  {pct !== null && (
                                    <span style={{ fontSize: "9px", fontWeight: 700, color: isUp ? "var(--green)" : isDn ? "var(--red)" : "var(--text-3)" }}>
                                      {isUp ? "▲" : isDn ? "▼" : "●"} {Math.abs(pct).toFixed(1)}%
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      {/* Total row */}
                      <tr style={{ borderTop: "2px solid var(--border)", background: "var(--surface-2)" }}>
                        <td style={{ padding: "8px 12px 8px 0", fontWeight: 700, color: "var(--text-1)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--accent)", flexShrink: 0 }} />
                            Total
                          </div>
                        </td>
                        {weeks.map((w, wi) => {
                          const total = raWoWData.cats.reduce((s, c) => s + (raWoWData.map[w]?.[c] ?? 0), 0);
                          const prev  = wi > 0 ? raWoWData.cats.reduce((s, c) => s + (raWoWData.map[weeks[wi - 1]]?.[c] ?? 0), 0) : null;
                          const pct   = prev !== null && prev > 0 ? ((total - prev) / prev) * 100 : null;
                          const isUp  = pct !== null && pct > 0;
                          const isDn  = pct !== null && pct < 0;
                          return (
                            <td key={w} style={{ padding: "8px 0 8px 12px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                                <span style={{ fontWeight: 700, color: "var(--accent)" }}>
                                  {total >= 1_000_000 ? `$${(total / 1_000_000).toFixed(2)}M` : `$${(total / 1_000).toFixed(1)}K`}
                                </span>
                                {pct !== null && (
                                  <span style={{ fontSize: "9px", fontWeight: 700, color: isUp ? "var(--green)" : isDn ? "var(--red)" : "var(--text-3)" }}>
                                    {isUp ? "▲" : isDn ? "▼" : "●"} {Math.abs(pct).toFixed(1)}%
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 8 }}>
                  Weeks: Sun–Sat · Showing {weeks.length} weeks · WoW % vs prior week
                </p>
                </>
              );
            })()}
          </div>
        </div>
        </> /* end Revenue Attribution tab */}

        {/* ══ LTS Summary Tab ══ — always mounted to preserve data across tab switches */}
        <div style={{ display: activeTab === "lts" ? "block" : "none" }}>
          <LTSSummarySection />
        </div>

        {/* ══ LTS Master Tab ══ — always mounted to preserve data across tab switches */}
        <div style={{ display: activeTab === "lts-master" ? "block" : "none" }}>
          <LTSMasterSection />
        </div>

        {/* ══ Ad Metrics Tab ══ — always mounted to preserve data across tab switches */}
        <div style={{ display: activeTab === "ad-metrics" ? "block" : "none" }}>
          <AdMetricsSection />
        </div>

      </div>

      {/* ══ Enlarged Chart Modal ══ */}
      {enlarged && (() => {
        if (enlarged === "ra-trend") {
          return (
            <ChartModal title="Revenue Trend by Category" color="var(--accent)" onClose={closeModal}>
              {raChartData.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "48px 0" }}>No data for selected range</p>
              ) : (
                <ResponsiveContainer width="100%" height={420}>
                  <BarChart data={raChartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--text-3)" }}
                      tickLine={false} axisLine={false}
                      interval={Math.max(0, Math.floor(raChartData.length / 8) - 1)} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                      tickFormatter={v => v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`} />
                    <Tooltip contentStyle={tooltipStyle}
                      formatter={(v: number, name: string) => [
                        v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : `$${(v / 1000).toFixed(2)}K`, name
                      ]} />
                    {allCategories.map((cat, i) => (
                      <Bar key={cat} dataKey={cat} stackId="a"
                        fill={categoryColor(cat, i)}
                        radius={i === allCategories.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
                        isAnimationActive={false} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 12 }}>
                {allCategories.map((cat, i) => (
                  <div key={cat} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: categoryColor(cat, i), flexShrink: 0 }} />
                    <span style={{ fontSize: "10px", color: "var(--text-2)" }}>{cat}</span>
                  </div>
                ))}
              </div>
            </ChartModal>
          );
        }
        const k = resolvedKPIs.find(kd => kd.col === enlarged);
        if (!k || !k.resolvedCol) return null;
        const chartData = kpiFiltered.map(r => ({
          date: r.date.slice(5),
          value: k.isPct
            ? (r.metrics[k.resolvedCol!] ?? 0) * 100
            : (r.metrics[k.resolvedCol!] ?? 0),
          avg28: rollingAvgs[r.date]?.[k.col] ?? null,
        }));
        return (
          <ChartModal title={k.label} color={k.color} onClose={closeModal}>
            <ResponsiveContainer width="100%" height={400}>
              <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id={`modal-${k.col}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={k.color} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={k.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--text-3)" }}
                  tickLine={false} axisLine={false}
                  interval={Math.max(1, Math.floor(chartData.length / 8) - 1)} />
                <YAxis tick={{ fontSize: 10, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                  tickFormatter={v =>
                    k.isPct
                      ? `${v.toFixed(2)}%`
                      : k.isRev
                        ? v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : `$${(v / 1000).toFixed(0)}K`
                        : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)
                  } />
                <Tooltip contentStyle={tooltipStyle}
                  formatter={(v: number, name: string) => [
                    fmtVal(v, k.isRev, k.isPct),
                    name === "avg28" ? "28D Avg" : k.label,
                  ]} />
                <Area type="monotone" dataKey="value" stroke={k.color} strokeWidth={2}
                  fill={`url(#modal-${k.col})`} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="avg28" stroke="rgba(255,255,255,0.5)"
                  strokeWidth={1.5} strokeDasharray="4 3"
                  dot={false} isAnimationActive={false} connectNulls={false} />
              </ComposedChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 14, height: 2, background: k.color, borderRadius: 1, display: "inline-block" }} />
                <span style={{ fontSize: "10px", color: "var(--text-3)" }}>Daily</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 14, height: 0, borderTop: "1.5px dashed rgba(255,255,255,0.5)", display: "inline-block" }} />
                <span style={{ fontSize: "10px", color: "var(--text-3)" }}>28D Avg</span>
              </div>
            </div>
          </ChartModal>
        );
      })()}

    </DashboardLayout>
  );
}
