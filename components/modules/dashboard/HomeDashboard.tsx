"use client";

import React, { useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PMCopilotPanel } from "./PMCopilotPanel";
import { useSnowflakeKPIs } from "@/hooks/useSnowflakeKPIs";
import { useReddit } from "@/hooks/useReddit";
import { useIndustryFeed } from "@/hooks/useIndustryFeed";
import { useForecastYTD } from "@/hooks/useForecastYTD";
import { useRedashActuals } from "@/hooks/useRedashActuals";
import { useAppSettings } from "@/hooks/useAppSettings";
import {
  buildCompletedWeeks, mapRedashRow, calculateWoWDelta,
  formatWBRValue, formatDelta, formatWeekLabel, formatWeekRange,
} from "@/lib/wbrUtils";
import { useFirebase } from "@/hooks/useFirebase";
import {
  ArrowRight, Sparkles, Activity, DollarSign, Users, Download,
  TrendingUp, TrendingDown, Minus, MessageSquare, Newspaper,
  BarChart2, Database, Radio, FileSpreadsheet, ExternalLink,
  Zap, RefreshCw, CalendarRange, Bug, Flame,
} from "lucide-react";

// ── Shared styles ──────────────────────────────────────────────────────────────

const CARD: React.CSSProperties = {
  background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 10,
};

const SECTION_LABEL: React.CSSProperties = {
  fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10,
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtRev(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000)     return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(2)}`;
}

function fmtKpi(val: number, type: "rev" | "pct" | "num"): string {
  if (type === "rev") {
    if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
    if (val >= 1_000)     return `$${(val / 1_000).toFixed(1)}K`;
    return `$${val.toFixed(2)}`;
  }
  if (type === "pct")  return `${(val * 100).toFixed(2)}%`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `${(val / 1_000).toFixed(0)}K`;
  return String(Math.round(val));
}

function wowDelta(rows: { date: string; metrics: Record<string, number> }[], col: string): number | null {
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  const latest = sorted[0]?.metrics[col];
  const prev   = sorted[7]?.metrics[col];
  if (latest == null || prev == null || prev === 0) return null;
  return ((latest - prev) / Math.abs(prev)) * 100;
}

function resolveCol(cols: string[], key: string): string | undefined {
  return cols.find(c => c === key.toLowerCase());
}

// ── KPI card definitions ───────────────────────────────────────────────────────

const KPI_DEFS = [
  { label: "DAU",         col: "dau",         icon: Users,       color: "#60A5FA", type: "num" as const, higherIsBetter: true  },
  { label: "MTX Revenue", col: "mtx_revenue",  icon: DollarSign,  color: "#34D399", type: "rev" as const, higherIsBetter: true  },
  { label: "Spenders",    col: "spenders",     icon: Zap,         color: "#A78BFA", type: "num" as const, higherIsBetter: true  },
  { label: "Installs",    col: "installs",     icon: Download,    color: "#F59E0B", type: "num" as const, higherIsBetter: true  },
  { label: "Conversion",  col: "conversion",   icon: TrendingUp,  color: "#F472B6", type: "pct" as const, higherIsBetter: true  },
  { label: "MTX ARPU",    col: "mtx_arpu",     icon: Activity,    color: "#FB923C", type: "rev" as const, higherIsBetter: true  },
];

// ── Navigation section cards ───────────────────────────────────────────────────

const NAV_CARDS = [
  { label: "Daily Metrics",    href: "/metrics",    icon: Activity,       color: "#60A5FA", desc: "Live KPIs · Revenue attribution · Trends" },
  { label: "Forecast",         href: "/forecast",   icon: FileSpreadsheet,color: "#34D399", desc: "Plan vs actual · Upload Excel forecast" },
  { label: "Community",        href: "/community",  icon: MessageSquare,  color: "#A78BFA", desc: "Reddit sentiment · Keyword trends" },
  { label: "Gaming Industry",  href: "/industry",   icon: Newspaper,      color: "#F59E0B", desc: "News · Competitor coverage · YouTube" },
  { label: "Dashboards",       href: "/dashboards", icon: BarChart2,      color: "#FB923C", desc: "Tableau · Redash embeds" },
  { label: "Queries",          href: "/queries",    icon: Database,       color: "#F472B6", desc: "Snowflake saved queries" },
  { label: "Ext. Signals",     href: "/external",   icon: Radio,          color: "#6EE7B7", desc: "Sensor Tower · Store ratings" },
];

// ── Sub-components ─────────────────────────────────────────────────────────────

function DeltaChip({ delta, higherIsBetter }: { delta: number | null; higherIsBetter?: boolean }) {
  if (delta == null) return <span style={{ fontSize: "10px", color: "var(--text-3)" }}>—</span>;
  const good = higherIsBetter ? delta >= 0 : delta <= 0;
  const color = good ? "var(--green-text)" : "var(--red-text)";
  const Icon  = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "11px", fontWeight: 600, color }}>
      <Icon style={{ width: 11, height: 11 }} />
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}

function SkeletonBar({ w = "100%", h = 12 }: { w?: string | number; h?: number }) {
  return (
    <div style={{ width: w, height: h, borderRadius: 4, background: "var(--surface-3)", animation: "pulse 1.5s ease-in-out infinite" }} />
  );
}

// ── WBR Snapshot Widget ────────────────────────────────────────────────────────

function WBRSnapshotWidget() {
  const { settings } = useAppSettings();
  const fieldMap = settings.wbrFieldMap;
  const gsConfig = settings.googleSheets;

  const [exportStatus, setExportStatus] = useState<"idle"|"loading"|"ok"|"error">("idle");
  const [exportMsg,    setExportMsg]    = useState("");

  // Fetch last ~4 weeks to ensure we have 2 completed
  const startDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 28);
    return d.toISOString().slice(0, 10);
  }, []);

  const { data, loading } = useRedashActuals(undefined, startDate);

  const lastTwo = useMemo(() => {
    if (!data?.rows?.length) return null;
    const daily = data.rows.map(r => mapRedashRow(r, fieldMap));
    const weeks  = buildCompletedWeeks(daily);
    return weeks.length >= 2 ? weeks.slice(-2) : null;
  }, [data, fieldMap]);

  async function handleExport() {
    if (!lastTwo) return;
    if (!gsConfig.enabled || !gsConfig.spreadsheetId || !gsConfig.serviceAccountEmail || !gsConfig.serviceAccountKey) {
      setExportMsg("Configure Google Sheets in Settings → Business Review first.");
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 4000);
      return;
    }
    setExportStatus("loading");
    setExportMsg("");
    try {
      const res = await fetch("/api/sheets/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadsheetId: gsConfig.spreadsheetId,
          sheetName:     gsConfig.sheetName || "WBR",
          dataRange:     gsConfig.dataRange   || "B3",
          summaryCell:   gsConfig.summaryCell || "E1",
          weeks: lastTwo.map(w => ({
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
      if (res.ok) { setExportStatus("ok"); setExportMsg("Exported ✓"); }
      else        { setExportStatus("error"); setExportMsg(json.error ?? "Export failed"); }
    } catch (e) {
      setExportStatus("error"); setExportMsg(String(e));
    }
    setTimeout(() => setExportStatus("idle"), 4000);
  }

  const WBR_HOME_METRICS = [
    { key: "installs"     as const, label: "Daily Installs",      color: "#60a5fa" },
    { key: "dau"          as const, label: "Avg DAU",             color: "#a78bfa" },
    { key: "grossRevenue" as const, label: "Daily Gross Revenue", color: "#34d399" },
    { key: "arpu"         as const, label: "ARPU",                color: "#f59e0b" },
  ];

  return (
    <div style={{ ...CARD, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        <div style={{ width: 20, height: 20, borderRadius: 5, background: "#34d39918", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CalendarRange style={{ width: 11, height: 11, color: "#34d399" }} />
        </div>
        <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Weekly Business Review</p>
        {lastTwo && (
          <span style={{ fontSize: "9px", color: "var(--text-3)", fontWeight: 400 }}>
            {formatWeekRange(lastTwo[0].weekStart, lastTwo[0].weekEnd)} vs {formatWeekRange(lastTwo[1].weekStart, lastTwo[1].weekEnd)}
          </span>
        )}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
          {lastTwo && (
            <button
              onClick={handleExport}
              disabled={exportStatus === "loading"}
              title="Export to Google Sheets"
              style={{
                display: "flex", alignItems: "center", gap: 4,
                padding: "3px 8px", borderRadius: 5, cursor: "pointer",
                fontSize: "10px", fontWeight: 600,
                border: `1px solid ${exportStatus === "ok" ? "rgba(52,211,153,0.4)" : exportStatus === "error" ? "rgba(248,113,113,0.4)" : "var(--border)"}`,
                background: exportStatus === "ok" ? "rgba(52,211,153,0.1)" : exportStatus === "error" ? "rgba(248,113,113,0.1)" : "var(--surface-3)",
                color: exportStatus === "ok" ? "#34d399" : exportStatus === "error" ? "#f87171" : "var(--text-2)",
                opacity: exportStatus === "loading" ? 0.6 : 1,
              }}
            >
              {exportStatus === "loading"
                ? <RefreshCw style={{ width: 10, height: 10, animation: "spin 1s linear infinite" }} />
                : <FileSpreadsheet style={{ width: 10, height: 10 }} />}
              {exportStatus === "ok" ? "Exported ✓" : exportStatus === "error" ? "Error" : "Sheets"}
            </button>
          )}
          <a href="/business-review" style={{ display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
            Full WBR <ArrowRight style={{ width: 10, height: 10 }} />
          </a>
        </div>
      </div>
      {exportMsg && (
        <p style={{ fontSize: "10px", color: exportStatus === "ok" ? "#34d399" : "#f87171", marginBottom: 8, marginTop: -6 }}>
          {exportMsg}
        </p>
      )}

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1, 2, 3, 4].map(i => <SkeletonBar key={i} h={34} />)}
        </div>
      ) : !lastTwo ? (
        <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "10px 0" }}>
          WBR data unavailable — check Redash connection in Settings.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {/* Column headers */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 100px 100px 72px", gap: 6, padding: "5px 8px", borderRadius: 6 }}>
            <span style={{ fontSize: "9px", fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em" }}>Metric</span>
            <span style={{ fontSize: "9px", fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", textAlign: "right" }}>{formatWeekLabel(lastTwo[0].weekStart)}</span>
            <span style={{ fontSize: "9px", fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", textAlign: "right" }}>{formatWeekLabel(lastTwo[1].weekStart)}</span>
            <span style={{ fontSize: "9px", fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", textAlign: "right" }}>Delta</span>
          </div>
          {WBR_HOME_METRICS.map((m, i) => {
            const prev  = lastTwo[0][m.key];
            const curr  = lastTwo[1][m.key];
            const delta = calculateWoWDelta(prev, curr);
            const dPos  = delta >= 0;
            return (
              <div key={m.key} style={{
                display: "grid", gridTemplateColumns: "1fr 100px 100px 72px", gap: 6,
                padding: "7px 8px", borderRadius: 6,
                background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                alignItems: "center",
              }}>
                <span style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-1)" }}>
                  <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: m.color, marginRight: 6, verticalAlign: "middle" }} />
                  {m.label}
                </span>
                <span style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  {formatWBRValue(m.key, prev)}
                </span>
                <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-1)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  {formatWBRValue(m.key, curr)}
                </span>
                <span style={{
                  fontSize: "11px", fontWeight: 600, textAlign: "right",
                  color: dPos ? "var(--green-text)" : "var(--red-text)",
                  fontVariantNumeric: "tabular-nums",
                }}>
                  {formatDelta(delta)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Firebase Summary Widget ─────────────────────────────────────────────────

function FirebaseSummaryWidget() {
  const { data, loading } = useFirebase({ days: 7, platform: "all", version: null });

  const statusColor = (s: string) =>
    s === "healthy" ? "var(--green)" : s === "watch" ? "var(--amber)" : "var(--red-text)";
  const statusBg = (s: string) =>
    s === "healthy" ? "rgba(34,197,94,0.1)" : s === "watch" ? "rgba(245,158,11,0.1)" : "rgba(239,68,68,0.1)";

  return (
    <div style={{ ...CARD, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        <div style={{ width: 20, height: 20, borderRadius: 5, background: "#FF6B3518", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Flame style={{ width: 11, height: 11, color: "#FF6B35" }} />
        </div>
        <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Firebase · 7d</p>
        {data?.live && <span style={{ fontSize: "9px", color: "var(--green)", fontWeight: 600, marginLeft: 2 }}>● Live</span>}
        <a href="/external" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
          Detail <ArrowRight style={{ width: 10, height: 10 }} />
        </a>
      </div>

      {loading && !data ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1,2,3].map(i => <SkeletonBar key={i} h={32} />)}
        </div>
      ) : !data ? (
        <p style={{ fontSize: "11px", color: "var(--text-3)" }}>Firebase unavailable</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {/* KPI row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {[
              { label: "Crash-free", value: data.crashlytics.crashFreeReliable ? `${data.crashlytics.crashFreeUsersPct.toFixed(2)}%` : "N/A",
                color: data.crashlytics.crashFreeUsersPct >= 99.5 ? "var(--green)" : data.crashlytics.crashFreeUsersPct >= 98 ? "var(--amber)" : "var(--red-text)" },
              { label: "Crashes", value: data.crashlytics.crashes7d.toLocaleString(), color: "var(--red-text)" },
              { label: "Affected Users", value: data.crashlytics.affectedUsers7d.toLocaleString(), color: "var(--amber)" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ padding: "8px 10px", borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: "9px", fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>{label}</p>
                <p style={{ fontSize: "15px", fontWeight: 700, color, letterSpacing: "-0.02em", lineHeight: 1 }}>{value}</p>
              </div>
            ))}
          </div>

          {/* Release health */}
          {data.releases.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {data.releases.map(r => (
                <div key={`${r.app}-${r.version}`} style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
                  borderRadius: 7, background: statusBg(r.status), border: `1px solid ${statusColor(r.status)}40`,
                }}>
                  <span style={{ fontSize: "12px" }}>{r.app === "android" ? "🤖" : "🍎"}</span>
                  <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-1)", flex: 1 }}>v{r.version}</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{r.notes.split("·")[0].trim()}</span>
                  <span style={{ fontSize: "9px", fontWeight: 700, textTransform: "uppercase",
                    color: statusColor(r.status), background: statusBg(r.status),
                    padding: "2px 6px", borderRadius: 4, border: `1px solid ${statusColor(r.status)}50` }}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function HomeDashboard() {
  const [copilotOpen, setCopilotOpen] = useState(false);
  const { settings } = useAppSettings();

  // Helper: is a home widget enabled?
  const w = (id: string) => {
    const found = settings.homeWidgets.find(x => x.id === id);
    return found ? found.enabled : true; // default show if not in settings yet
  };

  // Live data
  const { rows, columns: cols, loading: kpiLoading, error: kpiError, refresh: kpiRefresh, lastFetchedAt } = useSnowflakeKPIs();
  const { posts, loading: redditLoading, error: redditError } = useReddit(8);
  const { articles, loading: newsLoading } = useIndustryFeed();
  const forecast = useForecastYTD();

  const sorted    = useMemo(() => [...rows].sort((a, b) => b.date.localeCompare(a.date)), [rows]);
  const latestRow = sorted[0] ?? null;
  const latestDate = latestRow?.date ?? null;

  const resolvedKPIs = useMemo(
    () => KPI_DEFS.map(k => ({ ...k, resolvedCol: resolveCol(cols, k.col) })),
    [cols]
  );

  // Top 3 Reddit posts from last 2 days
  const twoDaysAgoUtc = Math.floor(Date.now() / 1000) - 2 * 24 * 60 * 60;
  const topPosts = useMemo(
    () => posts.filter(p => p.created_utc >= twoDaysAgoUtc).slice(0, 3),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts]
  );

  // Top 5 news articles
  const topNews = useMemo(() => articles.slice(0, 5), [articles]);

  // Last fetched time display
  const fetchedLabel = useMemo(() => {
    if (!lastFetchedAt) return null;
    return new Date(lastFetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }, [lastFetchedAt]);

  return (
    <DashboardLayout title="Home" subtitle="Command Center">
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

        {/* ── AI Summary / Copilot bar ── */}
        <section style={{
          ...CARD,
          padding: "16px 20px",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16,
          position: "relative", overflow: "hidden",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/PvZ2/pvz2-hero.jpg" alt="" aria-hidden="true" style={{
            position: "absolute", right: -20, top: 0, height: "100%", width: "320px",
            objectFit: "cover", objectPosition: "left center", opacity: 0.14,
            maskImage: "linear-gradient(to left, rgba(0,0,0,0.6) 0%, transparent 80%)",
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.6) 0%, transparent 80%)",
            pointerEvents: "none", userSelect: "none",
          }} />
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flex: 1 }}>
            <div style={{
              flexShrink: 0, width: 28, height: 28, borderRadius: 6,
              background: "rgba(91,92,246,0.12)", border: "1px solid rgba(91,92,246,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Sparkles style={{ width: 13, height: 13, color: "var(--accent)" }} />
            </div>
            <div>
              <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 4 }}>
                PM Copilot
              </p>
              <p style={{ fontSize: "12px", lineHeight: 1.6, color: "var(--text-2)", maxWidth: 680 }}>
                Your PvZ 2 command center. KPIs are live from Snowflake · Community feed from Reddit · Industry news from RSS.{" "}
                {latestDate && <span style={{ color: "var(--text-3)" }}>Data as of <strong style={{ color: "var(--text-2)" }}>{latestDate}</strong>{fetchedLabel && ` · fetched ${fetchedLabel}`}.</span>}
              </p>
            </div>
          </div>
          <button onClick={() => setCopilotOpen(true)} style={{
            flexShrink: 0, display: "flex", alignItems: "center", gap: 6,
            padding: "7px 13px", fontSize: "11px", fontWeight: 600, borderRadius: 6,
            background: "var(--surface-3)", border: "1px solid var(--border-strong)",
            color: "var(--text-1)", cursor: "pointer", whiteSpace: "nowrap",
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-1)"; }}
          >
            <Sparkles style={{ width: 12, height: 12 }} />
            Ask PM Copilot
          </button>
        </section>

        {/* ── Live KPI Cards ── */}
        {w("kpiCards") && (
        <section>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>
              Live KPIs {latestDate && <span style={{ fontWeight: 400, textTransform: "none" }}>— {latestDate}</span>}
            </p>
            {kpiError && <span style={{ fontSize: "10px", color: "var(--red-text)" }}>⚠ Snowflake error</span>}
            <button onClick={kpiRefresh} disabled={kpiLoading} style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 4,
              background: "transparent", border: "none", cursor: kpiLoading ? "not-allowed" : "pointer",
              color: "var(--text-3)", fontSize: "10px", padding: 0,
            }}>
              <RefreshCw style={{ width: 10, height: 10, animation: kpiLoading ? "spin 1s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10 }}>
            {resolvedKPIs.map(k => {
              const val   = k.resolvedCol && latestRow ? (latestRow.metrics[k.resolvedCol] ?? null) : null;
              const delta = k.resolvedCol ? wowDelta(rows, k.resolvedCol) : null;
              const Icon  = k.icon;
              return (
                <div key={k.label} style={{ ...CARD, padding: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <div style={{ width: 22, height: 22, borderRadius: 6, background: `${k.color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Icon style={{ width: 11, height: 11, color: k.color }} />
                    </div>
                    <span style={{ fontSize: "9px", fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{k.label}</span>
                  </div>
                  {kpiLoading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <SkeletonBar h={20} w="80%" />
                      <SkeletonBar h={10} w="50%" />
                    </div>
                  ) : (
                    <>
                      <p style={{ fontSize: "18px", fontWeight: 700, color: k.color, letterSpacing: "-0.02em", lineHeight: 1, marginBottom: 5 }}>
                        {val !== null ? fmtKpi(val, k.type) : "—"}
                      </p>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <DeltaChip delta={delta} higherIsBetter={k.higherIsBetter} />
                        <span style={{ fontSize: "9px", color: "var(--text-3)" }}>WoW</span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* ── WBR Snapshot ── */}
        {w("wbrSnapshot") && <WBRSnapshotWidget />}

        {/* ── Firebase Summary ── */}
        <FirebaseSummaryWidget />

        {/* ── Community + News + Forecast row ── */}
        {(w("redditFeed") || w("industryNews") || w("forecastYTD")) && (
        <section>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${[w("redditFeed"),w("industryNews"),w("forecastYTD")].filter(Boolean).length}, 1fr)`, gap: 14 }}>

            {/* Community Snapshot */}
            {w("redditFeed") && (
            <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <div style={{ width: 20, height: 20, borderRadius: 5, background: "#A78BFA18", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <MessageSquare style={{ width: 11, height: 11, color: "#A78BFA" }} />
                </div>
                <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Community</p>
                <a href="/community" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
                  See all <ArrowRight style={{ width: 10, height: 10 }} />
                </a>
              </div>

              {redditLoading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1,2,3].map(i => <SkeletonBar key={i} h={40} />)}
                </div>
              ) : redditError || topPosts.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>
                  {redditError ? "Reddit unavailable" : "No posts found"}
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {topPosts.map(post => {
                    const score = post.score ?? 0;
                    const sentiment = score > 50 ? "positive" : score < 10 ? "negative" : "neutral";
                    const sentimentColor = sentiment === "positive" ? "var(--green-text)" : sentiment === "negative" ? "var(--red-text)" : "var(--amber-text)";
                    return (
                      <a key={post.id} href={post.url} target="_blank" rel="noreferrer"
                        style={{ display: "block", padding: "9px 10px", borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)", textDecoration: "none", transition: "background 80ms" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--surface-3)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "var(--surface-2)")}
                      >
                        <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-1)", lineHeight: 1.4, marginBottom: 4 }}
                          className="line-clamp-2">
                          {post.title}
                        </p>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: "10px", color: sentimentColor, fontWeight: 600 }}>
                            {sentiment === "positive" ? "▲" : sentiment === "negative" ? "▼" : "●"} {score.toLocaleString()} pts
                          </span>
                          {post.link_flair_text && (
                            <span style={{ fontSize: "9px", color: "var(--text-3)", background: "var(--surface-3)", padding: "1px 5px", borderRadius: 4 }}>
                              {post.link_flair_text}
                            </span>
                          )}
                          <ExternalLink style={{ width: 9, height: 9, color: "var(--text-3)", marginLeft: "auto" }} />
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
            )}

            {/* Industry News */}
            {w("industryNews") && (
            <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <div style={{ width: 20, height: 20, borderRadius: 5, background: "#F59E0B18", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Newspaper style={{ width: 11, height: 11, color: "#F59E0B" }} />
                </div>
                <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Industry News</p>
                <a href="/industry" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
                  See all <ArrowRight style={{ width: 10, height: 10 }} />
                </a>
              </div>

              {newsLoading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1,2,3,4].map(i => <SkeletonBar key={i} h={34} />)}
                </div>
              ) : topNews.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>No articles loaded</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {topNews.map((article, i) => (
                    <a key={i} href={article.url} target="_blank" rel="noreferrer"
                      style={{ display: "block", padding: "8px 10px", borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)", textDecoration: "none", transition: "background 80ms" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "var(--surface-3)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "var(--surface-2)")}
                    >
                      <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-1)", lineHeight: 1.4, marginBottom: 3 }}
                        className="line-clamp-2">
                        {article.title}
                      </p>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: "9px", fontWeight: 600, color: "#F59E0B" }}>{article.sourceName}</span>
                        <span style={{ fontSize: "9px", color: "var(--text-3)" }}>
                          {article.pubDate ? new Date(article.pubDate).toLocaleDateString([], { month: "short", day: "numeric" }) : ""}
                        </span>
                        <ExternalLink style={{ width: 9, height: 9, color: "var(--text-3)", marginLeft: "auto" }} />
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Forecast YTD */}
            {w("forecastYTD") && (
            <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <div style={{ width: 20, height: 20, borderRadius: 5, background: "#34D39918", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <FileSpreadsheet style={{ width: 11, height: 11, color: "#34D399" }} />
                </div>
                <div>
                  <p style={{ ...SECTION_LABEL, marginBottom: 0 }}>Plan vs Actuals — YTD</p>
                  {forecast.loaded && forecast.hasData && (
                    <p style={{ fontSize: "9px", color: "var(--text-3)", marginTop: 1 }}>
                      From 25 Mar · {forecast.vintageLabel}{forecast.latestDate ? ` · actuals to ${forecast.latestDate}` : ""}
                    </p>
                  )}
                </div>
                <a href="/forecast" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
                  Detail <ArrowRight style={{ width: 10, height: 10 }} />
                </a>
              </div>

              {!forecast.loaded ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1,2,3,4].map(i => <SkeletonBar key={i} h={36} />)}
                </div>
              ) : !forecast.hasData ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: "12px 0" }}>
                  <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", lineHeight: 1.5 }}>
                    No forecast loaded.
                  </p>
                  <a href="/forecast" style={{
                    display: "flex", alignItems: "center", gap: 5, padding: "6px 12px",
                    borderRadius: 6, background: "rgba(52,211,153,0.10)", border: "1px solid rgba(52,211,153,0.2)",
                    color: "#34D399", fontSize: "11px", fontWeight: 600, textDecoration: "none",
                  }}>
                    <FileSpreadsheet style={{ width: 11, height: 11 }} /> Upload forecast
                  </a>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {/* 3 revenue metrics from forecast */}
                  {[forecast.totalRevenue, forecast.mtxRevenue, forecast.adRevenue].map(m => {
                    const hasActual = m.actual != null && m.actual > 0;
                    const hasPlan   = m.plan   != null && m.plan   > 0;
                    const isAdRev   = m.label === "Ad Revenue";
                    const vari      = m.variance;
                    return (
                      <div key={m.label} style={{ padding: "8px 10px", borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                        <p style={{ fontSize: "9px", fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 5 }}>
                          {m.label}{m.label === "Total Revenue" ? " (MTX)" : ""}
                        </p>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontSize: "15px", fontWeight: 700, color: hasActual ? "#34D399" : "var(--text-3)", letterSpacing: "-0.02em" }}>
                            {hasActual ? fmtRev(m.actual!) : isAdRev ? "—" : "—"}
                          </span>
                          {hasPlan && (
                            <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                              Plan: <span style={{ color: "var(--text-2)" }}>{fmtRev(m.plan!)}</span>
                            </span>
                          )}
                          {vari != null && (
                            <span style={{ marginLeft: "auto", fontSize: "11px", fontWeight: 600,
                              color: vari >= 0 ? "var(--green-text)" : "var(--red-text)" }}>
                              {vari >= 0 ? "+" : ""}{vari.toFixed(1)}%
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                          {hasActual
                            ? <span style={{ fontSize: "9px", color: "var(--text-3)" }}>Actual (Snowflake){hasPlan ? " · vs Plan (Excel)" : ""}</span>
                            : isAdRev
                              ? <span style={{ fontSize: "9px", color: "#F59E0B" }}>Plan only · actuals excluded</span>
                              : <span style={{ fontSize: "9px", color: "var(--text-3)" }}>Awaiting Snowflake data</span>
                          }
                        </div>
                      </div>
                    );
                  })}

                  {/* Avg DAU from Redash */}
                  <div style={{ padding: "8px 10px", borderRadius: 7, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                    <p style={{ fontSize: "9px", fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 5 }}>Avg DAU</p>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontSize: "15px", fontWeight: 700, color: "#60A5FA", letterSpacing: "-0.02em" }}>
                        {forecast.avgDau.actual != null ? fmtKpi(forecast.avgDau.actual, "num") : forecast.rdLoading ? "…" : "—"}
                      </span>
                      {forecast.avgDau.plan != null && (
                        <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                          Plan: <span style={{ color: "var(--text-2)" }}>{fmtKpi(forecast.avgDau.plan, "num")}</span>
                        </span>
                      )}
                      {forecast.avgDau.variance != null && (
                        <span style={{ marginLeft: "auto", fontSize: "11px", fontWeight: 600,
                          color: forecast.avgDau.variance >= 0 ? "var(--green-text)" : "var(--red-text)" }}>
                          {forecast.avgDau.variance >= 0 ? "+" : ""}{forecast.avgDau.variance.toFixed(1)}%
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "9px", color: "var(--text-3)" }}>Actual (Redash){forecast.avgDau.plan != null ? " · vs Plan (Excel)" : ""}</span>
                  </div>
                </div>
              )}
            </div>
            )}

          </div>
        </section>
        )}

        {/* ── Quick Access nav cards ── */}
        {w("navCards") && (
        <section>
          <p style={SECTION_LABEL}>Quick Access</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
            {NAV_CARDS.map(card => {
              const Icon = card.icon;
              return (
                <a key={card.href} href={card.href} style={{ ...CARD, padding: "12px 12px", textDecoration: "none", transition: "background 80ms, border-color 80ms" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "var(--surface-2)"; (e.currentTarget as HTMLElement).style.borderColor = `${card.color}30`; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "var(--surface-1)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: `${card.color}14`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
                    <Icon style={{ width: 14, height: 14, color: card.color }} />
                  </div>
                  <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-1)", marginBottom: 3 }}>{card.label}</p>
                  <p style={{ fontSize: "10px", color: "var(--text-3)", lineHeight: 1.4 }}>{card.desc}</p>
                </a>
              );
            })}
          </div>
        </section>
        )}

      </div>

      <PMCopilotPanel
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        kpiContext={(() => {
          const cols = resolvedKPIs.filter(k => k.resolvedCol);
          if (cols.length === 0 || sorted.length === 0) return undefined;
          // Header summary
          const headerLines = [`Latest: ${latestDate}`];
          cols.forEach(k => {
            if (!k.resolvedCol) return;
            const val    = latestRow?.metrics[k.resolvedCol] ?? null;
            const delta  = wowDelta(rows, k.resolvedCol);
            const last28 = sorted.slice(0, 28).map(r => r.metrics[k.resolvedCol!] ?? 0);
            const avg4w  = last28.length ? last28.reduce((a, b) => a + b, 0) / last28.length : null;
            headerLines.push(
              `${k.label}: ${val != null ? val.toLocaleString() : "N/A"}` +
              (delta != null ? ` (WoW: ${delta > 0 ? "+" : ""}${delta.toFixed(1)}%)` : "") +
              (avg4w != null ? ` | 4-wk avg: ${Math.round(avg4w).toLocaleString()}` : "")
            );
          });
          // Full historical table (last 90 rows)
          const dataRows = sorted.slice(0, 90);
          const colHeaders = ["Date", ...cols.map(k => k.label)];
          const tableHeader = `| ${colHeaders.join(" | ")} |`;
          const tableSep    = `| ${colHeaders.map(() => "---").join(" | ")} |`;
          const tableBody   = dataRows.map(r =>
            `| ${r.date} | ${cols.map(k => {
              const v = k.resolvedCol ? (r.metrics[k.resolvedCol] ?? null) : null;
              return v != null ? v.toLocaleString() : "—";
            }).join(" | ")} |`
          ).join("\n");
          return `${headerLines.join("\n")}\n\n${tableHeader}\n${tableSep}\n${tableBody}`;
        })()}
        redditContext={topPosts.length > 0 ? topPosts.slice(0, 5).map(p =>
          `• [${p.score} pts] ${p.title}`
        ).join("\n") : undefined}
        forecastContext={forecast.loaded && forecast.hasData ? [
          `Period: YTD from 25 Mar`,
          forecast.totalRevenue ? `Total Revenue — Plan: ${forecast.totalRevenue.plan?.toLocaleString() ?? "N/A"} | Actual: ${forecast.totalRevenue.actual?.toLocaleString() ?? "N/A"} | Variance: ${forecast.totalRevenue.variance != null ? forecast.totalRevenue.variance.toFixed(1) + "%" : "N/A"}` : null,
          forecast.mtxRevenue   ? `MTX Revenue   — Plan: ${forecast.mtxRevenue.plan?.toLocaleString()   ?? "N/A"} | Actual: ${forecast.mtxRevenue.actual?.toLocaleString()   ?? "N/A"} | Variance: ${forecast.mtxRevenue.variance   != null ? forecast.mtxRevenue.variance.toFixed(1)   + "%" : "N/A"}` : null,
          forecast.adRevenue    ? `Ad Revenue    — Plan: ${forecast.adRevenue.plan?.toLocaleString()    ?? "N/A"} | Actual: ${forecast.adRevenue.actual?.toLocaleString()    ?? "N/A"} | Variance: ${forecast.adRevenue.variance    != null ? forecast.adRevenue.variance.toFixed(1)    + "%" : "N/A"}` : null,
          forecast.avgDau       ? `Avg DAU       — Plan: ${forecast.avgDau.plan?.toLocaleString()       ?? "N/A"} | Actual: ${forecast.avgDau.actual?.toLocaleString()       ?? "N/A"} | Variance: ${forecast.avgDau.variance       != null ? forecast.avgDau.variance.toFixed(1)       + "%" : "N/A"}` : null,
        ].filter(Boolean).join("\n") : undefined}
      />
    </DashboardLayout>
  );
}
