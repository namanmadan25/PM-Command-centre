"use client";

import React, { useMemo, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { RefreshCw, Wifi, WifiOff, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useAdMetrics, type AdMetricsRow } from "@/hooks/useAdMetrics";

// ── Helpers ────────────────────────────────────────────────────────────────────

function isoToday(): string { return new Date().toISOString().slice(0, 10); }
function isoOffset(days: number): string {
  const d = new Date(); d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function fmtRev(v: number) {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000)     return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(2)}`;
}
function fmtNum(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return Math.round(v).toLocaleString();
}
function fmtPct(v: number) { return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`; }
function pctDelta(a: number, b: number): number | null {
  if (b === 0) return null;
  return ((a - b) / b) * 100;
}

function getSundayOf(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - d.getUTCDay()); // Sunday = 0, so diff = -day
  return d.toISOString().slice(0, 10);
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 10,
};
const SECTION_LABEL: React.CSSProperties = {
  fontSize: "10px", fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10,
};
const TOOLTIP_STYLE: React.CSSProperties = {
  background: "var(--surface-2)", border: "1px solid var(--border)",
  borderRadius: 8, fontSize: "11px", color: "var(--text-1)",
};

const PRESETS = [
  { label: "7D",   days: 7 },
  { label: "30D",  days: 30 },
  { label: "90D",  days: 90 },
  { label: "180D", days: 180 },
  { label: "365D", days: 365 },
];

const AD_COLORS = {
  EA2:       { line: "#5B5CF6", fill: "#5B5CF620" },
  OFFERWALL: { line: "#F59E0B", fill: "#F59E0B20" },
  AUTOPLAY:  { line: "#34D399", fill: "#34D39920" },
  ANDROID:   "#5B5CF6",
  IOS:       "#F59E0B",
};

// ── Types ──────────────────────────────────────────────────────────────────────

type PlatformFilter = "ALL" | "ANDROID" | "IOS";

interface WeekBucket {
  week: string;  // ISO monday date
  label: string; // "W1 (Apr 7–13)"
  EA2_REVENUE: number;
  EA2_IMPRESSIONS: number;
  EA2_ECPM: number;
  OFFERWALL_REVENUE: number;
  OFFERWALL_IMPRESSIONS: number;
  OFFERWALL_ECPM: number;
  TOTAL_AD_REVENUE: number;
  TOTAL_IMPRESSIONS: number;
  TOTAL_ECPM: number;
  DEU: number;
  IMPRESSIONS_PER_DEU: number;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function DeltaBadge({ val }: { val: number | null }) {
  if (val === null) return <span style={{ color: "var(--text-3)", fontSize: 11 }}>—</span>;
  const color = val >= 0 ? "var(--green)" : "var(--red-text)";
  const bg    = val >= 0 ? "rgba(52,211,153,0.1)" : "rgba(239,68,68,0.1)";
  const Icon  = Math.abs(val) < 0.05 ? Minus : val > 0 ? TrendingUp : TrendingDown;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10,
      fontWeight: 600, color, background: bg, borderRadius: 999, padding: "2px 7px" }}>
      <Icon style={{ width: 9, height: 9 }} />
      {fmtPct(val)}
    </span>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ ...CARD, padding: "14px 16px" }}>
      <p style={SECTION_LABEL}>{title}</p>
      {children}
    </div>
  );
}

// ── Main section ───────────────────────────────────────────────────────────────

export function AdMetricsSection() {
  const [preset,      setPreset]      = useState<number>(30);
  const [customFrom,  setCustomFrom]  = useState("");
  const [customTo,    setCustomTo]    = useState("");
  const [useCustom,   setUseCustom]   = useState(false);
  const [platform,    setPlatform]    = useState<PlatformFilter>("ALL");
  const [wowWeeks,    setWowWeeks]    = useState<number>(2);

  const startDate = useCustom && customFrom ? customFrom : isoOffset(preset);
  const endDate   = useCustom && customTo   ? customTo   : isoToday();

  const { rows, loading, error, refresh, lastFetchedAt } = useAdMetrics(startDate, endDate);

  // Apply platform filter
  const filtered = useMemo<AdMetricsRow[]>(() => {
    if (platform === "ALL") return rows;
    return rows.filter(r => r.PLATFORM.toUpperCase() === platform);
  }, [rows, platform]);

  // Aggregate by date (summing across platforms when ALL is selected)
  const byDate = useMemo(() => {
    const map: Record<string, AdMetricsRow & { _count: number }> = {};
    for (const r of filtered) {
      if (!map[r.DATE]) {
        map[r.DATE] = { ...r, _count: 1 };
      } else {
        const e = map[r.DATE];
        e.EA2_REVENUE          += r.EA2_REVENUE;
        e.EA2_IMPRESSIONS      += r.EA2_IMPRESSIONS;
        e.AUTOPLAY_REVENUE     += r.AUTOPLAY_REVENUE;
        e.AUTOPLAY_IMPRESSIONS += r.AUTOPLAY_IMPRESSIONS;
        e.OFFERWALL_REVENUE    += r.OFFERWALL_REVENUE;
        e.OFFERWALL_IMPRESSIONS+= r.OFFERWALL_IMPRESSIONS;
        e.TOTAL_AD_REVENUE     += r.TOTAL_AD_REVENUE;
        e.TOTAL_IMPRESSIONS    += r.TOTAL_IMPRESSIONS;
        e.DEU                   = (e.DEU ?? 0) + (r.DEU ?? 0);
        e._count++;
        // Recompute eCPMs
        e.EA2_ECPM       = e.EA2_IMPRESSIONS       > 0 ? +(e.EA2_REVENUE       / e.EA2_IMPRESSIONS       * 1000).toFixed(2) : 0;
        e.AUTOPLAY_ECPM  = e.AUTOPLAY_IMPRESSIONS  > 0 ? +(e.AUTOPLAY_REVENUE  / e.AUTOPLAY_IMPRESSIONS  * 1000).toFixed(2) : 0;
        e.OFFERWALL_ECPM = e.OFFERWALL_IMPRESSIONS > 0 ? +(e.OFFERWALL_REVENUE / e.OFFERWALL_IMPRESSIONS * 1000).toFixed(2) : 0;
        e.TOTAL_ECPM     = e.TOTAL_IMPRESSIONS     > 0 ? +(e.TOTAL_AD_REVENUE  / e.TOTAL_IMPRESSIONS     * 1000).toFixed(2) : 0;
        e.IMPRESSIONS_PER_DEU = e.DEU && e.DEU > 0 ? +(e.TOTAL_IMPRESSIONS / e.DEU).toFixed(2) : 0;
      }
    }
    return Object.values(map).sort((a, b) => a.DATE.localeCompare(b.DATE));
  }, [filtered]);

  // Chart data: date label shortened (MM-DD)
  const chartData = useMemo(() => byDate.map(r => ({
    ...r,
    label: r.DATE.slice(5),
  })), [byDate]);

  // ── WoW buckets ─────────────────────────────────────────────────────────────
  const weekBuckets = useMemo<WeekBucket[]>(() => {
    const bucketMap: Record<string, WeekBucket> = {};
    for (const r of byDate) {
      const sunday = getSundayOf(r.DATE);
      if (!bucketMap[sunday]) {
        const end = new Date(sunday + "T00:00:00Z");
        end.setUTCDate(end.getUTCDate() + 6);
        const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
        bucketMap[sunday] = {
          week: sunday,
          label: `${fmt(new Date(sunday + "T00:00:00Z"))}–${fmt(end)}`,
          EA2_REVENUE: 0, EA2_IMPRESSIONS: 0, EA2_ECPM: 0,
          OFFERWALL_REVENUE: 0, OFFERWALL_IMPRESSIONS: 0, OFFERWALL_ECPM: 0,
          TOTAL_AD_REVENUE: 0, TOTAL_IMPRESSIONS: 0, TOTAL_ECPM: 0,
          DEU: 0, IMPRESSIONS_PER_DEU: 0,
        };
      }
      const b = bucketMap[sunday];
      b.EA2_REVENUE          += r.EA2_REVENUE;
      b.EA2_IMPRESSIONS      += r.EA2_IMPRESSIONS;
      b.OFFERWALL_REVENUE    += r.OFFERWALL_REVENUE;
      b.OFFERWALL_IMPRESSIONS+= r.OFFERWALL_IMPRESSIONS;
      b.TOTAL_AD_REVENUE     += r.TOTAL_AD_REVENUE;
      b.TOTAL_IMPRESSIONS    += r.TOTAL_IMPRESSIONS;
      b.DEU                  += r.DEU ?? 0;
    }
    // Compute weekly eCPMs
    for (const b of Object.values(bucketMap)) {
      b.EA2_ECPM       = b.EA2_IMPRESSIONS       > 0 ? +(b.EA2_REVENUE       / b.EA2_IMPRESSIONS       * 1000).toFixed(2) : 0;
      b.OFFERWALL_ECPM = b.OFFERWALL_IMPRESSIONS > 0 ? +(b.OFFERWALL_REVENUE / b.OFFERWALL_IMPRESSIONS * 1000).toFixed(2) : 0;
      b.TOTAL_ECPM     = b.TOTAL_IMPRESSIONS     > 0 ? +(b.TOTAL_AD_REVENUE  / b.TOTAL_IMPRESSIONS     * 1000).toFixed(2) : 0;
      b.IMPRESSIONS_PER_DEU = b.DEU > 0 ? +(b.TOTAL_IMPRESSIONS / b.DEU).toFixed(2) : 0;
    }
    return Object.values(bucketMap).sort((a, b) => b.week.localeCompare(a.week));
  }, [byDate]);

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
    border: "1px solid",
    borderColor: active ? "var(--accent)"      : "var(--border)",
    background:  active ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
    color:       active ? "var(--accent)"      : "var(--text-2)",
  });

  const inputStyle: React.CSSProperties = {
    background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6,
    color: "var(--text-1)", fontSize: "11px", padding: "3px 8px",
  };

  const interval = Math.max(0, Math.floor(chartData.length / 10) - 1);
  const noData = chartData.length === 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

      {/* ── Status bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {loading
          ? <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
          : error
          ? <WifiOff style={{ width: 11, height: 11, color: "var(--red-text)" }} />
          : <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
        }
        <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
          {loading ? "Fetching Ad Metrics from Snowflake…"
            : error ? `Error: ${error}`
            : rows.length > 0
            ? `${byDate.length} days · ${startDate} → ${endDate} · fetched ${lastFetchedAt ? new Date(lastFetchedAt).toLocaleTimeString() : ""}`
            : "No data returned"}
        </span>
        <button onClick={refresh} disabled={loading} style={{
          marginLeft: "auto", display: "flex", alignItems: "center", gap: 5,
          padding: "4px 10px", borderRadius: 6, cursor: loading ? "not-allowed" : "pointer",
          background: "var(--surface-2)", border: "1px solid var(--border)",
          color: loading ? "var(--text-3)" : "var(--text-2)", fontSize: "11px",
          opacity: loading ? 0.5 : 1,
        }}>
          <RefreshCw style={{ width: 10, height: 10, animation: loading ? "spin 1s linear infinite" : "none" }} />
          Refresh
        </button>
      </div>

      {/* ── Filters ── */}
      <div style={{ ...CARD, padding: "12px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>

        {/* Date presets */}
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Range</span>
          {PRESETS.map(p => (
            <button key={p.days} style={btnStyle(!useCustom && preset === p.days)}
              onClick={() => { setPreset(p.days); setUseCustom(false); }}>
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom date range */}
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input type="date" style={inputStyle} value={customFrom}
            onChange={e => { setCustomFrom(e.target.value); setUseCustom(true); }} />
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>→</span>
          <input type="date" style={inputStyle} value={customTo}
            onChange={e => { setCustomTo(e.target.value); setUseCustom(true); }} />
        </div>

        {/* Platform filter */}
        <div style={{ display: "flex", gap: 5, alignItems: "center", marginLeft: "auto" }}>
          <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Platform</span>
          {(["ALL", "ANDROID", "IOS"] as PlatformFilter[]).map(p => (
            <button key={p} style={btnStyle(platform === p)} onClick={() => setPlatform(p)}>
              {p === "ALL" ? "All" : p.charAt(0) + p.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-3)", fontSize: "13px" }}>
          Loading ad metrics…
        </div>
      )}

      {error && (
        <div style={{ ...CARD, padding: "16px", color: "var(--red-text)", fontSize: "12px" }}>
          ⚠ {error}
        </div>
      )}

      {!loading && !error && noData && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-3)", fontSize: "13px" }}>
          No ad data for the selected range and platform.
        </div>
      )}

      {!loading && !error && !noData && <>

        {/* ── EA² Charts ── */}
        <div>
          <p style={{ ...SECTION_LABEL, fontSize: "12px", color: "var(--accent)" }}>EA² (Rewarded Video)</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>

            <ChartCard title="EA² Revenue">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtRev} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [fmtRev(v), "EA² Revenue"]} />
                  <Line type="monotone" dataKey="EA2_REVENUE" stroke={AD_COLORS.EA2.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="EA² Impressions">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtNum} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [fmtNum(v), "Impressions"]} />
                  <Line type="monotone" dataKey="EA2_IMPRESSIONS" stroke={AD_COLORS.EA2.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="EA² eCPM">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => `$${v.toFixed(2)}`} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`$${v.toFixed(2)}`, "eCPM"]} />
                  <Line type="monotone" dataKey="EA2_ECPM" stroke={AD_COLORS.EA2.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="DEU (Daily Engaged Users)">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtNum} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [fmtNum(v), "DEU"]} />
                  <Line type="monotone" dataKey="DEU" stroke="#60A5FA" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

          </div>
        </div>

        {/* ── Offerwall Charts ── */}
        <div>
          <p style={{ ...SECTION_LABEL, fontSize: "12px", color: "#F59E0B" }}>Offerwall</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>

            <ChartCard title="Offerwall Revenue">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtRev} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [fmtRev(v), "Offerwall Revenue"]} />
                  <Line type="monotone" dataKey="OFFERWALL_REVENUE" stroke={AD_COLORS.OFFERWALL.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Offerwall Impressions">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtNum} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [fmtNum(v), "Impressions"]} />
                  <Line type="monotone" dataKey="OFFERWALL_IMPRESSIONS" stroke={AD_COLORS.OFFERWALL.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Offerwall eCPM">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => `$${v.toFixed(2)}`} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`$${v.toFixed(2)}`, "eCPM"]} />
                  <Line type="monotone" dataKey="OFFERWALL_ECPM" stroke={AD_COLORS.OFFERWALL.line} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Impressions per DEU">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={v => v.toFixed(1)} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [v.toFixed(2), "Impressions / DEU"]} />
                  <Line type="monotone" dataKey="IMPRESSIONS_PER_DEU" stroke="#E879F9" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

          </div>
        </div>

        {/* ── Total Ad Revenue vs Platform (overlay if ALL) ── */}
        {platform === "ALL" && (
          <ChartCard title="Total Ad Revenue — Android vs iOS">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart margin={{ top: 4, right: 8, left: -10, bottom: 0 }}
                data={(() => {
                  const andRows = rows.filter(r => r.PLATFORM.toUpperCase() === "ANDROID");
                  const iosRows = rows.filter(r => r.PLATFORM.toUpperCase() === "IOS");
                  const dates = [...new Set(rows.map(r => r.DATE))].sort();
                  const andMap = Object.fromEntries(andRows.map(r => [r.DATE, r.TOTAL_AD_REVENUE]));
                  const iosMap = Object.fromEntries(iosRows.map(r => [r.DATE, r.TOTAL_AD_REVENUE]));
                  return dates.map(d => ({ label: d.slice(5), android: andMap[d] ?? 0, ios: iosMap[d] ?? 0 }));
                })()}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={interval} />
                <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtRev} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number, name: string) => [fmtRev(v), name === "android" ? "Android" : "iOS"]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="android" stroke={AD_COLORS.ANDROID} strokeWidth={2} dot={false} isAnimationActive={false} name="Android" />
                <Line type="monotone" dataKey="ios"     stroke={AD_COLORS.IOS}     strokeWidth={2} dot={false} isAnimationActive={false} name="iOS" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* ── Week-on-Week Comparison ── */}
        {weekBuckets.length >= 2 && (
          <div style={{ ...CARD, padding: "14px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <p style={SECTION_LABEL}>Week-on-Week Comparison</p>
              <span style={{ fontSize: "11px", color: "var(--text-3)", marginLeft: 4 }}>Show</span>
              {[2, 4, 6, 8].map(n => (
                <button key={n} onClick={() => setWowWeeks(n)}
                  style={{ padding: "2px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
                    borderColor: wowWeeks === n ? "var(--accent)" : "var(--border)",
                    background: wowWeeks === n ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
                    color: wowWeeks === n ? "var(--accent)" : "var(--text-2)" }}>
                  {n}W
                </button>
              ))}
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["Week", "Total Rev", "WoW", "EA² Rev", "WoW", "EA² eCPM", "WoW", "OW Rev", "WoW", "OW eCPM", "WoW", "Impressions", "WoW", "DEU", "WoW", "Imp/DEU", "WoW"].map((h, i) => (
                      <th key={i} style={{ textAlign: i === 0 ? "left" : "right", padding: "6px 8px",
                        color: "var(--text-3)", fontWeight: 700, fontSize: "9px",
                        textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weekBuckets.slice(0, wowWeeks).map((w, i) => {
                    const prev = weekBuckets[i + 1];
                    const d = (cur: number, prv?: number) => prev ? pctDelta(cur, prv ?? 0) : null;
                    return (
                      <tr key={w.week} style={{ borderBottom: "1px solid var(--border)", background: i === 0 ? "rgba(91,92,246,0.05)" : undefined }}>
                        <td style={{ padding: "7px 8px", fontWeight: i === 0 ? 700 : 400, color: i === 0 ? "var(--text-1)" : "var(--text-2)", whiteSpace: "nowrap" }}>
                          {i === 0 && <span style={{ fontSize: 9, color: "var(--accent)", marginRight: 4 }}>●</span>}
                          {w.label}
                        </td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)", fontWeight: 600 }}>{fmtRev(w.TOTAL_AD_REVENUE)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.TOTAL_AD_REVENUE, prev?.TOTAL_AD_REVENUE)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>{fmtRev(w.EA2_REVENUE)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.EA2_REVENUE, prev?.EA2_REVENUE)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>${w.EA2_ECPM.toFixed(2)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.EA2_ECPM, prev?.EA2_ECPM)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>{fmtRev(w.OFFERWALL_REVENUE)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.OFFERWALL_REVENUE, prev?.OFFERWALL_REVENUE)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>${w.OFFERWALL_ECPM.toFixed(2)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.OFFERWALL_ECPM, prev?.OFFERWALL_ECPM)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>{fmtNum(w.TOTAL_IMPRESSIONS)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.TOTAL_IMPRESSIONS, prev?.TOTAL_IMPRESSIONS)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>{fmtNum(w.DEU)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.DEU, prev?.DEU)} /></td>
                        <td style={{ padding: "7px 8px", textAlign: "right", color: "var(--text-1)" }}>{w.IMPRESSIONS_PER_DEU.toFixed(2)}</td>
                        <td style={{ padding: "7px 8px", textAlign: "right" }}><DeltaBadge val={d(w.IMPRESSIONS_PER_DEU, prev?.IMPRESSIONS_PER_DEU)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 8 }}>Weeks: Sun–Sat · WoW % vs prior week</p>
          </div>
        )}

      </>}
    </div>
  );
}
