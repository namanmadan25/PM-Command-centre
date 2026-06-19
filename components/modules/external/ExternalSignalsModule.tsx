"use client";

import React, { useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Star, Download, AlertTriangle, RefreshCw, Smartphone, Apple, Wifi, WifiOff, Bug, Rocket, Filter } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useSensorTower } from "@/hooks/useSensorTower";
import { useFirebase, type FirebaseFilters } from "@/hooks/useFirebase";
import type { STSalesRow } from "@/hooks/useSensorTower";

// ── Design tokens ────────────────────────────────────────────────────────────
const CARD: React.CSSProperties = {
  background: "var(--surface-1)",
  border: "1px solid var(--border)",
  borderRadius: 10,
};
const tooltipStyle: React.CSSProperties = {
  background: "var(--surface-3)", border: "1px solid var(--border)",
  borderRadius: 8, fontSize: 11, color: "var(--text-1)",
};

// ── Mock data ────────────────────────────────────────────────────────────────

// Sensor Tower — store rankings over last 14 days
const ST_RANK_TREND = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  ios_strategy:   Math.round(4  + Math.sin(i * 0.5) * 3),
  ios_overall:    Math.round(82 + Math.sin(i * 0.4) * 12),
  android_strategy: Math.round(7  + Math.cos(i * 0.6) * 4),
  android_overall:Math.round(95 + Math.cos(i * 0.3) * 15),
}));

const ST_DOWNLOADS = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  ios:     Math.round(12000 + Math.sin(i * 0.7) * 3000),
  android: Math.round(21000 + Math.cos(i * 0.5) * 4000),
}));

const ST_REVENUE = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  ios:     Math.round(48000 + Math.sin(i * 0.6) * 8000),
  android: Math.round(32000 + Math.cos(i * 0.4) * 6000),
}));

// Google Play Console — vitals
const GP_CRASH_TREND = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  crash_rate: parseFloat((0.8 + Math.sin(i * 0.8) * 0.3).toFixed(2)),
  anr_rate:   parseFloat((0.3 + Math.cos(i * 0.5) * 0.1).toFixed(2)),
}));

const GP_INSTALLS = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  installs: Math.round(18000 + Math.sin(i * 0.6) * 4000),
  uninstalls: Math.round(6000 + Math.cos(i * 0.4) * 1500),
}));

// App Store Connect — ratings + reviews
const ASC_RATINGS_TREND = Array.from({ length: 14 }, (_, i) => ({
  day: `May ${i + 1}`,
  rating: parseFloat((4.2 + Math.sin(i * 0.3) * 0.2).toFixed(2)),
}));

const ASC_REVIEWS = [
  { id: 1, date: "May 14", rating: 5, title: "Best tower defense game!", body: "Absolutely love the new Thymed Event. PvZ2 keeps getting better!", territory: "US" },
  { id: 2, date: "May 14", rating: 2, title: "Constant crashes", body: "Game crashes every time I try to open Arena. Android 14.", territory: "UK" },
  { id: 3, date: "May 13", rating: 4, title: "Great but needs work", body: "Love the new plants but Penny's Pursuit timer is way too short.", territory: "IN" },
  { id: 4, date: "May 13", rating: 1, title: "Lost all my progress", body: "After the update I lost 6 months of progress. Please fix ASAP.", territory: "AU" },
  { id: 5, date: "May 12", rating: 5, title: "Amazing update", body: "The new world is incredible. Best content in months!", territory: "CA" },
  { id: 6, date: "May 12", rating: 3, title: "Pay to win getting worse", body: "Getting harder to compete without spending on seed packets.", territory: "DE" },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
function Delta({ v, invert = false, unit = "" }: { v: number; invert?: boolean; unit?: string }) {
  const isGood = invert ? v < 0 : v > 0;
  const color = isGood ? "var(--green)" : v === 0 ? "var(--text-3)" : "var(--red-text)";
  const Icon = v > 0 ? TrendingUp : v < 0 ? TrendingDown : null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "11px", fontWeight: 600, color }}>
      {Icon && <Icon style={{ width: 10, height: 10 }} />}
      {v > 0 ? "+" : ""}{v}{unit}
    </span>
  );
}

function StatCard({ label, value, delta, deltaInvert = false, deltaUnit = "", sub, icon }: {
  label: string; value: string | number; delta?: number; deltaInvert?: boolean; deltaUnit?: string; sub?: string; icon?: React.ReactNode;
}) {
  return (
    <div style={{ ...CARD, padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        {icon && <span style={{ color: "var(--text-3)" }}>{icon}</span>}
        <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
      </div>
      <p style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.02em", lineHeight: 1 }}>{value}</p>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5 }}>
        {delta !== undefined && <Delta v={delta} invert={deltaInvert} unit={deltaUnit} />}
        {sub && <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{sub}</span>}
      </div>
    </div>
  );
}

function SectionHeader({ title, badge }: { title: string; badge?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0" }}>
      <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)" }}>{title}</span>
      {badge && (
        <span style={{ fontSize: "9px", padding: "1px 7px", borderRadius: 4, background: "var(--accent-dim)", border: "1px solid var(--accent-border)", color: "var(--accent-text)", fontWeight: 600 }}>
          {badge}
        </span>
      )}
    </div>
  );
}

// ── Star rating component ────────────────────────────────────────────────────
function Stars({ rating }: { rating: number }) {
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[1,2,3,4,5].map((s) => (
        <Star key={s} style={{ width: 9, height: 9, fill: s <= rating ? "#F59E0B" : "transparent", color: s <= rating ? "#F59E0B" : "var(--text-3)" }} />
      ))}
    </span>
  );
}

// ── Platform pill ────────────────────────────────────────────────────────────
function PlatformPill({ platform }: { platform: "ios" | "android" }) {
  const isIos = platform === "ios";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4, padding: "1px 7px",
      borderRadius: 4, fontSize: "10px", fontWeight: 600,
      background: isIos ? "rgba(0,122,255,0.12)" : "rgba(52,211,153,0.12)",
      border: `1px solid ${isIos ? "rgba(0,122,255,0.3)" : "rgba(52,211,153,0.3)"}`,
      color: isIos ? "#60A5FA" : "#34D399",
    }}>
      {isIos ? <Apple style={{ width: 9, height: 9 }} /> : <Smartphone style={{ width: 9, height: 9 }} />}
      {isIos ? "iOS" : "Android"}
    </span>
  );
}

// ── Tabs ─────────────────────────────────────────────────────────────────────
type SignalsTab = "sensor_tower" | "firebase" | "competitors";

const TABS: { id: SignalsTab; label: string; icon: string }[] = [
  { id: "sensor_tower", label: "Sensor Tower", icon: "📡" },
  { id: "firebase",     label: "Firebase",     icon: "🔥" },
  { id: "competitors",  label: "Competitors",  icon: "🏁" },
];

// ── Main component ───────────────────────────────────────────────────────────
export function ExternalSignalsModule() {
  const [activeTab, setActiveTab] = useState<SignalsTab>("sensor_tower");
  const [fbFilters, setFbFilters] = useState<FirebaseFilters>({ days: 7, platform: "android", version: null });
  const st = useSensorTower();
  const firebase = useFirebase(fbFilters);

  return (
    <DashboardLayout title="External Signals" subtitle="Store ecosystem · Sensor Tower · Firebase · Google Play · App Store">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── Top bar ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", gap: 2, background: "var(--surface-2)", padding: 3, borderRadius: 8, border: "1px solid var(--border)" }}>
            {TABS.map(({ id, label, icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} style={{
                padding: "4px 14px", borderRadius: 6, fontSize: "12px", cursor: "pointer",
                fontWeight: activeTab === id ? 600 : 400,
                background: activeTab === id ? "var(--surface-1)" : "transparent",
                border: `1px solid ${activeTab === id ? "var(--border)" : "transparent"}`,
                color: activeTab === id ? "var(--text-1)" : "var(--text-3)",
              }}>
                {icon} {label}
              </button>
            ))}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            {activeTab === "sensor_tower" && (
              <>
                {st.loading ? (
                  <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
                ) : st.data ? (
                  <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
                ) : (
                  <WifiOff style={{ width: 11, height: 11, color: "var(--amber)" }} />
                )}
                <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                  Sensor Tower ·{" "}
                  {st.loading ? "fetching…"
                    : st.data ? `live${st.cached ? " (cached)" : ""} · ${st.fetchedAt ? formatDistanceToNow(new Date(st.fetchedAt), { addSuffix: true }) : ""}`
                    : "unavailable"}
                </span>
                {st.error && <span style={{ fontSize: "10px", color: "var(--amber)" }} title={st.error}>⚠ {st.error}</span>}
              </>
            )}
            {activeTab === "firebase" && (
              <>
                {firebase.loading ? (
                  <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
                ) : firebase.data ? (
                  <Wifi style={{ width: 11, height: 11, color: firebase.data.live ? "var(--green)" : "var(--amber)" }} />
                ) : (
                  <WifiOff style={{ width: 11, height: 11, color: "var(--amber)" }} />
                )}
                <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                  Firebase ·{" "}
                  {firebase.loading ? "fetching…"
                    : firebase.data ? `${firebase.data.live ? "live" : "mock"}${firebase.cached ? " (cached)" : ""} · ${firebase.fetchedAt ? formatDistanceToNow(new Date(firebase.fetchedAt), { addSuffix: true }) : ""}`
                    : "unavailable"}
                </span>
                {firebase.error && <span style={{ fontSize: "10px", color: "var(--amber)" }} title={firebase.error}>⚠ {firebase.error}</span>}
              </>
            )}
            <button
              onClick={activeTab === "firebase" ? firebase.refresh : st.refresh}
              disabled={activeTab === "firebase" ? firebase.loading : st.loading}
              style={{
                display: "flex", alignItems: "center", gap: 5, padding: "4px 10px",
                borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)",
                color: (activeTab === "firebase" ? firebase.loading : st.loading) ? "var(--text-3)" : "var(--text-2)", fontSize: "11px", fontWeight: 500,
                cursor: (activeTab === "firebase" ? firebase.loading : st.loading) ? "not-allowed" : "pointer", opacity: (activeTab === "firebase" ? firebase.loading : st.loading) ? 0.5 : 1,
              }}>
              <RefreshCw style={{ width: 10, height: 10, animation: (activeTab === "firebase" ? firebase.loading : st.loading) ? "spin 1s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>
        </div>

        {activeTab === "sensor_tower" && <SensorTowerTab st={st} />}
        {activeTab === "firebase"     && <FirebaseTab firebase={firebase} filters={fbFilters} onFilters={setFbFilters} />}
        {activeTab === "competitors"  && <CompetitorsTab st={st} />}

      </div>
    </DashboardLayout>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmtK(n: number) { return n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n); }
function fmtUSD(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n}`;
}
function pctDelta(cur: number, prev: number) {
  if (prev === 0) return 0;
  return Math.round(((cur - prev) / prev) * 100 * 10) / 10;
}
function last7sum(rows: STSalesRow[], key: "downloads" | "revenue") {
  return rows.slice(-7).reduce((s, r) => s + r[key], 0);
}
function prior7sum(rows: STSalesRow[], key: "downloads" | "revenue") {
  const len = rows.length;
  return rows.slice(Math.max(0, len - 14), len - 7).reduce((s, r) => s + r[key], 0);
}

// ── Sensor Tower Tab ─────────────────────────────────────────────────────────
function SensorTowerTab({ st }: { st: ReturnType<typeof useSensorTower> }) {
  const mainGame = st.data?.mainGame;
  const android  = mainGame?.android ?? [];
  const ios      = mainGame?.ios     ?? [];
  const isLive  = !!st.data;

  const combined = useMemo(() => {
    const dateSet = new Set([...android.map(r => r.date), ...ios.map(r => r.date)]);
    return Array.from(dateSet).sort().map(date => ({
      day:     date.slice(5),
      android: android.find(r => r.date === date)?.downloads ?? 0,
      ios:     ios.find(r => r.date === date)?.downloads     ?? 0,
    }));
  }, [android, ios]);

  const revCombined = useMemo(() => {
    const dateSet = new Set([...android.map(r => r.date), ...ios.map(r => r.date)]);
    return Array.from(dateSet).sort().map(date => ({
      day:     date.slice(5),
      android: android.find(r => r.date === date)?.revenue ?? 0,
      ios:     ios.find(r => r.date === date)?.revenue     ?? 0,
    }));
  }, [android, ios]);

  const dlAndroid7  = last7sum(android, "downloads");
  const dlIos7      = last7sum(ios,     "downloads");
  const revAndroid7 = last7sum(android, "revenue");
  const revIos7     = last7sum(ios,     "revenue");
  const dlDeltaA    = pctDelta(dlAndroid7,  prior7sum(android, "downloads"));
  const dlDeltaI    = pctDelta(dlIos7,      prior7sum(ios,     "downloads"));
  const revDeltaA   = pctDelta(revAndroid7, prior7sum(android, "revenue"));
  const revDeltaI   = pctDelta(revIos7,     prior7sum(ios,     "revenue"));

  if (st.loading) return <LoadingSkeleton />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHeader title="Downloads (WW)" badge={isLive ? "Live · Sensor Tower" : "Mock"} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        <StatCard label="Android Downloads (7d)" value={isLive ? fmtK(dlAndroid7)  : "147.0K"} delta={isLive ? dlDeltaA  : -2.1} deltaUnit="%" sub="vs prior 7d" icon={<Smartphone style={{width:12,height:12}}/>} />
        <StatCard label="iOS Downloads (7d)"     value={isLive ? fmtK(dlIos7)      : "84.2K"}  delta={isLive ? dlDeltaI  : 6.4}  deltaUnit="%" sub="vs prior 7d" icon={<Apple style={{width:12,height:12}}/>} />
        <StatCard label="Android Rev Est (7d)"   value={isLive ? fmtUSD(revAndroid7): "$224K"}  delta={isLive ? revDeltaA : -1.8} deltaUnit="%" sub="Sensor Tower est." />
        <StatCard label="iOS Rev Est (7d)"       value={isLive ? fmtUSD(revIos7)   : "$336K"}  delta={isLive ? revDeltaI : 4.2}  deltaUnit="%" sub="Sensor Tower est." />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>Daily Downloads · iOS + Android · 30d</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={isLive ? combined : ST_DOWNLOADS} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={5} barGap={1}>
              <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor((isLive ? combined : ST_DOWNLOADS).length / 6)} />
              <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={(v) => fmtK(v)} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmtK(v), ""]} />
              <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
              <Bar dataKey="android" fill="#34D399" radius={[2,2,0,0]} name="Android" stackId="a" />
              <Bar dataKey="ios"     fill="#60A5FA" radius={[2,2,0,0]} name="iOS"     stackId="a" />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
            {[["Android","#34D399"],["iOS","#60A5FA"]].map(([l,c]) => (
              <span key={l} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 8, background: c, display: "inline-block", borderRadius: 2 }} />{l}
              </span>
            ))}
          </div>
        </div>
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
            Revenue Estimate · iOS + Android · 30d
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>Sensor Tower est.</span>
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={isLive ? revCombined : ST_REVENUE} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor((isLive ? revCombined : ST_REVENUE).length / 6)} />
              <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={fmtUSD} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmtUSD(v), ""]} />
              <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
              <Line type="monotone" dataKey="android" stroke="#34D399" dot={false} strokeWidth={2} name="Android" />
              <Line type="monotone" dataKey="ios"     stroke="#60A5FA" dot={false} strokeWidth={2} name="iOS" />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
            {[["Android","#34D399"],["iOS","#60A5FA"]].map(([l,c]) => (
              <span key={l} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 2, background: c, display: "inline-block", borderRadius: 1 }} />{l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Competitors Tab ───────────────────────────────────────────────────────────
const APP_COLORS: Record<string, string> = {
  "Plants vs Zombies 2": "#16A34A",
  "Raid Rush: Tower Defense TD": "#EF4444",
  "Rush Royale: Tower Defense TD": "#F59E0B",
  "Clash Royale":        "#8B5CF6",
  "Kingdom Guard: Tower Defense": "#06B6D4",
  "Lucky Defense":       "#EC4899",
};

function CompetitorsTab({ st }: { st: ReturnType<typeof useSensorTower> }) {
  const [metric,   setMetric]   = useState<"downloads" | "revenue">("downloads");
  const [platform, setPlatform] = useState<"combined" | "android" | "ios">("combined");

  if (st.loading) return <LoadingSkeleton />;

  const mainGame    = st.data?.mainGame;
  const competitors = st.data?.competitors ?? [];
  const allApps     = mainGame ? [mainGame, ...competitors] : competitors;

  function getPlatformRows(app: typeof mainGame) {
    if (!app) return [];
    if (platform === "android") return app.android;
    if (platform === "ios")     return app.ios;
    // Combined: sum ios + android by date
    const dateSet = new Set([...app.android.map(r => r.date), ...app.ios.map(r => r.date)]);
    return Array.from(dateSet).sort().map(date => ({
      date,
      downloads: (app.android.find(r => r.date === date)?.downloads ?? 0) + (app.ios.find(r => r.date === date)?.downloads ?? 0),
      revenue:   (app.android.find(r => r.date === date)?.revenue   ?? 0) + (app.ios.find(r => r.date === date)?.revenue   ?? 0),
    }));
  }

  // Build chart data: all apps on same date axis
  const allRows = allApps.map(a => getPlatformRows(a));
  const dateSet = new Set(allRows.flatMap(rows => rows.map(r => r.date)));
  const chartData = Array.from(dateSet).sort().map(date => {
    const point: Record<string, string | number> = { day: date.slice(5) };
    allApps.forEach((app, i) => {
      const row = allRows[i].find(r => r.date === date);
      point[app.name] = row ? row[metric] : 0;
    });
    return point;
  });

  // 7-day KPIs
  const kpis = allApps.map(app => {
    const rows = getPlatformRows(app);
    const val7    = last7sum(rows, metric);
    const valPrev = prior7sum(rows, metric);
    return { name: app.name, val7, delta: pctDelta(val7, valPrev) };
  }).sort((a, b) => b.val7 - a.val7);

  const fmtVal = (v: number) => metric === "downloads" ? fmtK(v) : fmtUSD(v);
  const isLive = !!st.data;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Metric</span>
          {([["downloads","📥 Downloads"],["revenue","💰 Revenue"]] as const).map(([m, label]) => (
            <button key={m} style={btnStyle(metric === m)} onClick={() => setMetric(m)}>{label}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 20, background: "var(--border)" }} />
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Platform</span>
          {([["combined","All"],["android","Android"],["ios","iOS"]] as const).map(([p, label]) => (
            <button key={p} style={btnStyle(platform === p)} onClick={() => setPlatform(p)}>{label}</button>
          ))}
        </div>
        {!isLive && <span style={{ fontSize: "10px", color: "var(--amber)", marginLeft: "auto" }}>⚠ No live data</span>}
      </div>

      {/* Leaderboard KPI cards */}
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${allApps.length}, 1fr)`, gap: 10 }}>
        {kpis.map((kpi, i) => (
          <div key={kpi.name} style={{ ...CARD, padding: "12px 14px", borderColor: i === 0 ? APP_COLORS[kpi.name] : "var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: APP_COLORS[kpi.name] ?? "#888", flexShrink: 0 }} />
              <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{kpi.name}</span>
              {i === 0 && <span style={{ marginLeft: "auto", fontSize: "9px", background: "var(--accent-dim)", border: "1px solid var(--accent-border)", color: "var(--accent-text)", padding: "1px 5px", borderRadius: 3 }}>🏆 #1</span>}
            </div>
            <p style={{ fontSize: "20px", fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.02em", lineHeight: 1 }}>{fmtVal(kpi.val7)}</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
              <Delta v={kpi.delta} unit="%" />
              <span style={{ fontSize: "10px", color: "var(--text-3)" }}>vs prior 7d</span>
            </div>
          </div>
        ))}
      </div>

      {/* Trend chart */}
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
          {metric === "downloads" ? "Daily Downloads" : "Revenue Estimate"} Comparison · 30d
          <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>
            {platform === "combined" ? "iOS + Android" : platform === "ios" ? "iOS only" : "Android only"} · Sensor Tower est.
          </span>
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
            <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 6)} />
            <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} tickFormatter={metric === "revenue" ? fmtUSD : fmtK} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmtVal(v), ""]} />
            <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
            {allApps.map(app => (
              <Line key={app.name} type="monotone" dataKey={app.name}
                stroke={APP_COLORS[app.name] ?? "#888"} dot={false}
                strokeWidth={app.name === "Plants vs Zombies 2" ? 2.5 : 1.5}
                strokeDasharray={app.name === "Plants vs Zombies 2" ? undefined : "4 2"}
                name={app.name} />
            ))}
          </LineChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 8, flexWrap: "wrap" }}>
          {allApps.map(app => (
            <span key={app.name} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 10, height: 2, background: APP_COLORS[app.name] ?? "#888", display: "inline-block", borderRadius: 1 }} />
              {app.name}
            </span>
          ))}
        </div>
      </div>

      {/* Market share */}
      {chartData.length > 0 && (
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
            Market Share (7d {metric === "downloads" ? "Downloads" : "Revenue"})
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {kpis.map(kpi => {
              const total = kpis.reduce((s, k) => s + k.val7, 0);
              const pct   = total > 0 ? Math.round((kpi.val7 / total) * 100) : 0;
              return (
                <div key={kpi.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: "11px", color: "var(--text-2)", width: 110, flexShrink: 0 }}>{kpi.name}</span>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: "var(--surface-3)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: APP_COLORS[kpi.name] ?? "#888", borderRadius: 4, transition: "width 0.4s ease" }} />
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 600, color: APP_COLORS[kpi.name] ?? "var(--text-2)", width: 36, textAlign: "right" }}>{pct}%</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)", width: 64, textAlign: "right" }}>{fmtVal(kpi.val7)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function btnStyle(active: boolean): React.CSSProperties {
  return {
    padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
    background: active ? "var(--surface-3)" : "transparent",
    border: `1px solid ${active ? "var(--border-strong)" : "var(--border)"}`,
    color: active ? "var(--text-1)" : "var(--text-3)",
  };
}

function LoadingSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {[1,2,3].map(i => (
        <div key={i} style={{ height: 80, borderRadius: 8, background: "var(--surface-2)", animation: "pulse 1.5s ease-in-out infinite" }} />
      ))}
    </div>
  );
}

// ── Firebase Tab ───────────────────────────────────────────────────────────────

// ── Firebase Tab ────────────────────────────────────────────────────────────
const DATE_PRESETS: { label: string; days: number }[] = [
  { label: "7d",  days: 7  },
  { label: "14d", days: 14 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
];

function MockBadge() {
  return (
    <span style={{
      fontSize: "9px", padding: "1px 6px", borderRadius: 4, fontWeight: 600,
      background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)", color: "var(--amber)",
    }}>
      MOCK
    </span>
  );
}

function FirebaseTab({
  firebase, filters, onFilters,
}: {
  firebase: ReturnType<typeof useFirebase>;
  filters: FirebaseFilters;
  onFilters: (f: FirebaseFilters) => void;
}) {
  const data = firebase.data;
  const availableVersions = data?.availableVersions ?? [];

  if (firebase.loading && !data) return <LoadingSkeleton />;
  if (!data) {
    return (
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ fontSize: "12px", color: "var(--text-3)" }}>Firebase data unavailable.</p>
      </div>
    );
  }

  const crashTrend = data.crashlytics.trend.map((row) => ({
    day: row.date,   // full YYYY-MM-DD for display
    crashes: row.crashes,
    affectedUsers: row.affectedUsers,
  }));

  // Per-platform trend — merge by date for split Android/iOS view
  const allDates = Array.from(new Set([
    ...(data.crashlytics.platformTrend?.android ?? []).map(r => r.date),
    ...(data.crashlytics.platformTrend?.ios     ?? []).map(r => r.date),
  ])).sort();
  const androidMap = new Map((data.crashlytics.platformTrend?.android ?? []).map(r => [r.date, r]));
  const iosMap     = new Map((data.crashlytics.platformTrend?.ios     ?? []).map(r => [r.date, r]));
  const splitTrend = allDates.map(date => ({
    day:             date,   // full YYYY-MM-DD
    androidCrashes:  androidMap.get(date)?.crashes       ?? 0,
    iosCrashes:      iosMap.get(date)?.crashes            ?? 0,
    androidAffected: androidMap.get(date)?.affectedUsers  ?? 0,
    iosAffected:     iosMap.get(date)?.affectedUsers       ?? 0,
  }));
  const showSplit = filters.platform === "all" && splitTrend.length > 0
    && (splitTrend.some(r => r.androidCrashes > 0) && splitTrend.some(r => r.iosCrashes > 0));

  // Format date label: "May 21" style
  const fmtDay = (d: string) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const releaseTone: Record<string, { color: string; border: string; bg: string }> = {
    healthy: { color: "var(--green)", border: "rgba(34,197,94,0.35)", bg: "rgba(34,197,94,0.08)" },
    watch:   { color: "var(--amber)", border: "rgba(245,158,11,0.35)", bg: "rgba(245,158,11,0.08)" },
    risk:    { color: "var(--red-text)", border: "rgba(239,68,68,0.35)", bg: "rgba(239,68,68,0.08)" },
  };

  const appLabel: Record<"android" | "ios" | "ios_china", string> = {
    android: "Android",
    ios: "iOS",
    ios_china: "iOS China",
  };

  const crashFreeReliable = data.crashlytics.crashFreeReliable;

  const filterBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: "3px 10px", borderRadius: 5, fontSize: "11px", fontWeight: active ? 600 : 400,
    cursor: "pointer", border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
    background: active ? "var(--accent-dim)" : "var(--surface-2)",
    color: active ? "var(--accent-text)" : "var(--text-3)",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHeader title="Firebase Crashlytics" badge={data.live ? "Live · BigQuery" : "Mock · set GOOGLE_SERVICE_ACCOUNT_JSON"} />

      {/* Filter bar */}
      <div style={{ ...CARD, padding: "10px 14px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <Filter style={{ width: 12, height: 12, color: "var(--text-3)" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Range</span>
          <div style={{ display: "flex", gap: 4 }}>
            {DATE_PRESETS.map(({ label, days }) => (
              <button key={days} style={filterBtnStyle(filters.days === days)}
                onClick={() => onFilters({ ...filters, days })}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Platform</span>
          <div style={{ display: "flex", gap: 4 }}>
            {(["android", "ios", "all"] as const).map(p => (
              <button key={p} style={filterBtnStyle(filters.platform === p)}
                onClick={() => onFilters({ ...filters, platform: p })}>
                {p === "android" ? "🤖 Android" : p === "ios" ? "🍎 iOS" : "All"}
              </button>
            ))}
          </div>
        </div>

        {availableVersions.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Version</span>
            <select
              value={filters.version ?? ""}
              onChange={e => onFilters({ ...filters, version: e.target.value || null })}
              style={{
                padding: "3px 8px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
                background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text-2)",
              }}>
              <option value="">All versions</option>
              {availableVersions.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        )}

        <span style={{ fontSize: "11px", color: "var(--text-3)", marginLeft: "auto" }}>
          {data.live ? `Live · ${data.source.projectId}` : "Mock data"} ·{" "}
          <span style={{ color: "var(--text-2)" }}>Project {data.source.projectId}</span>
        </span>

        {firebase.loading && (
          <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
        )}
      </div>

      {/* KPI cards — 3 live metrics + crash-free */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>

        {/* Crash-free users */}
        <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Bug style={{ width: 11, height: 11, color: "var(--text-3)" }} />
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Crash-free Users</span>
          </div>
          {crashFreeReliable ? (
            <>
              <p style={{
                fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, margin: 0,
                color: data.crashlytics.crashFreeUsersPct >= 99.5 ? "var(--green)"
                     : data.crashlytics.crashFreeUsersPct >= 98   ? "var(--amber)"
                     : "var(--red-text)",
              }}>
                {data.crashlytics.crashFreeUsersPct.toFixed(2)}%
              </p>
              <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0, lineHeight: 1.4 }}>
                {crashFreeReliable ? `${filters.days}d · ${data.source.analyticsDataset}` : "Needs Firebase Analytics BigQuery export"}
              </p>
            </>
          ) : (
            <>
              <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-3)", margin: 0 }}>N/A</p>
              <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0, lineHeight: 1.4 }}>
                Requires Firebase Analytics BigQuery export.{" "}
                <span style={{ color: "var(--amber)" }}>Enable in Firebase Console → Integrations → BigQuery.</span>
              </p>
            </>
          )}
        </div>

        {/* Crashes */}
        <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle style={{ width: 11, height: 11, color: "var(--text-3)" }} />
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Fatal Crashes</span>
          </div>
          <p style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, margin: 0, color: "var(--text-1)" }}>
            {data.crashlytics.crashes7d.toLocaleString()}
          </p>
          <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>{filters.days}d · {data.live ? "Live" : "Mock"}</p>
        </div>

        {/* Affected users */}
        <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <AlertTriangle style={{ width: 11, height: 11, color: "var(--text-3)" }} />
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Affected Users</span>
          </div>
          <p style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, margin: 0, color: "var(--text-1)" }}>
            {data.crashlytics.affectedUsers7d.toLocaleString()}
          </p>
          <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>{filters.days}d · unique users</p>
        </div>

        {/* Open issues */}
        <div style={{ ...CARD, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Bug style={{ width: 11, height: 11, color: "var(--text-3)" }} />
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Open Issues</span>
          </div>
          <p style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, margin: 0, color: "var(--text-1)" }}>
            {data.crashlytics.issuesOpen.toLocaleString()}
          </p>
          <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>distinct crash signatures</p>
        </div>
      </div>

      {/* Crash trend chart + Release monitoring side by side */}
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14 }}>

        {/* Crash trend */}
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12, margin: "0 0 12px" }}>
            Crash Trend · {filters.days}d
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>
              {data.live ? "Live · Crashlytics" : "Mock data"}
              {showSplit && <span style={{ marginLeft: 6, color: "var(--accent)" }}>· Android vs iOS</span>}
            </span>
          </p>
          {(showSplit ? splitTrend : crashTrend).length === 0 ? (
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No crash data for this period.</p>
            </div>
          ) : showSplit ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={splitTrend} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                  tickFormatter={fmtDay}
                  interval={Math.max(0, Math.floor(splitTrend.length / 7) - 1)} />
                <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={fmtDay} />
                <Legend wrapperStyle={{ fontSize: "10px", paddingTop: 4 }} />
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <Line type="monotone" dataKey="androidCrashes"  stroke="#4ade80"          dot={false} strokeWidth={2}               name="Android Crashes" />
                <Line type="monotone" dataKey="iosCrashes"      stroke="var(--red-text)"  dot={false} strokeWidth={2}               name="iOS Crashes" />
                <Line type="monotone" dataKey="androidAffected" stroke="#4ade80"          dot={false} strokeWidth={1.5} strokeDasharray="4 2" name="Android Affected" />
                <Line type="monotone" dataKey="iosAffected"     stroke="var(--amber)"     dot={false} strokeWidth={1.5} strokeDasharray="4 2" name="iOS Affected" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={crashTrend} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                  tickFormatter={fmtDay}
                  interval={Math.max(0, Math.floor(crashTrend.length / 7) - 1)} />
                <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={fmtDay} />
                <Legend wrapperStyle={{ fontSize: "10px", paddingTop: 4 }} />
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <Line type="monotone" dataKey="crashes"       stroke="var(--red-text)" dot={false} strokeWidth={2}               name="Crashes" />
                <Line type="monotone" dataKey="affectedUsers" stroke="var(--amber)"    dot={false} strokeWidth={1.5} strokeDasharray="4 2" name="Affected Users" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Release monitoring — live version crash health */}
        <div style={{ ...CARD, padding: 16, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", flex: 1, margin: 0 }}>Release Monitoring</p>
            {data.live ? (
              <span style={{ fontSize: "9px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--green)", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)", padding: "2px 6px", borderRadius: 4 }}>Live · 90d</span>
            ) : <MockBadge />}
          </div>
          {data.releases.length === 0 ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <p style={{ fontSize: "11px", color: "var(--text-3)" }}>No release data available.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
              {data.releases.map((release) => {
                const tone = releaseTone[release.status];
                // Extract active users from notes for prominent display
                const activeMatch = release.notes.match(/([\d,]+) active users/);
                const activeUsers = activeMatch ? activeMatch[1] : null;
                return (
                  <div key={`${release.app}-${release.version}`} style={{ padding: "12px 14px", borderRadius: 8, background: tone.bg, border: `1px solid ${tone.border}` }}>
                    {/* Header */}
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                      <span style={{ fontSize: "14px" }}>{release.app === "android" ? "🤖" : "🍎"}</span>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)", flex: 1 }}>
                        {appLabel[release.app]} · v{release.version}
                      </span>
                      <span style={{ fontSize: "9px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em",
                        color: tone.color, background: "rgba(0,0,0,0.15)", padding: "2px 6px", borderRadius: 4 }}>
                        {release.status}
                      </span>
                    </div>
                    {/* Active users — prominent */}
                    {activeUsers && (
                      <div style={{ marginBottom: 6 }}>
                        <span style={{ fontSize: "22px", fontWeight: 700, color: tone.color, letterSpacing: "-0.02em" }}>
                          {activeUsers}
                        </span>
                        <span style={{ fontSize: "11px", color: "var(--text-3)", marginLeft: 4 }}>active users</span>
                      </div>
                    )}
                    {/* Detail notes */}
                    <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>{release.notes}</p>
                    <p style={{ fontSize: "10px", color: "var(--text-3)", margin: "4px 0 0" }}>Since {release.releasedAt}</p>
                  </div>
                );
              })}
            </div>
          )}
          {!data.live && (
            <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 10, marginBottom: 0 }}>
              Connect Firebase App Distribution or Play Console for live release data.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Google Play Tab ──────────────────────────────────────────────────────────
function GooglePlayTab() {
  const crashRate = 0.92;
  const anrRate   = 0.28;
  const crashBad  = crashRate > 1.09; // GP threshold for "bad"
  const anrBad    = anrRate   > 0.47;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHeader title="Android Vitals" badge="Google Play Console" />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        <StatCard label="Crash Rate"     value={`${crashRate}%`} delta={-0.12} deltaInvert deltaUnit="%" sub="30d crash-free sessions" icon={<AlertTriangle style={{width:12,height:12}}/>} />
        <StatCard label="ANR Rate"       value={`${anrRate}%`}   delta={0.03}  deltaInvert deltaUnit="%" sub="30d ANR-free sessions"    icon={<AlertTriangle style={{width:12,height:12}}/>} />
        <StatCard label="Rating"         value="4.3"             delta={0.1}                sub="Play Store avg"                         icon={<Star style={{width:12,height:12}}/>} />
        <StatCard label="Installs (30d)" value="620K"            delta={3.2}   deltaUnit="%" sub="new installs"                          icon={<Download style={{width:12,height:12}}/>} />
      </div>

      {/* Vitals status */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div style={{ ...CARD, padding: 12, borderColor: crashBad ? "var(--red)" : "var(--green)", display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "18px" }}>{crashBad ? "🔴" : "🟢"}</span>
          <div>
            <p style={{ fontSize: "11px", fontWeight: 600, color: crashBad ? "var(--red-text)" : "var(--green-text)" }}>
              {crashBad ? "Crash rate above threshold" : "Crash rate within threshold"}
            </p>
            <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>
              {crashRate}% · Google Play threshold: &lt;1.09% · {crashBad ? "At risk of Play Store demotion" : "Healthy"}
            </p>
          </div>
        </div>
        <div style={{ ...CARD, padding: 12, borderColor: anrBad ? "var(--red)" : "var(--green)", display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "18px" }}>{anrBad ? "🔴" : "🟢"}</span>
          <div>
            <p style={{ fontSize: "11px", fontWeight: 600, color: anrBad ? "var(--red-text)" : "var(--green-text)" }}>
              {anrBad ? "ANR rate above threshold" : "ANR rate within threshold"}
            </p>
            <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>
              {anrRate}% · Google Play threshold: &lt;0.47% · {anrBad ? "At risk of Play Store demotion" : "Healthy"}
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {/* Crash + ANR trend */}
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
            Crash & ANR Rate · 14d
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>% of sessions</span>
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={GP_CRASH_TREND} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                interval={Math.floor(GP_CRASH_TREND.length / 5)} />
              <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, ""]} />
              <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
              <Line type="monotone" dataKey="crash_rate" stroke="var(--red-text)"  dot={false} strokeWidth={2} name="Crash" />
              <Line type="monotone" dataKey="anr_rate"   stroke="var(--amber)"     dot={false} strokeWidth={2} name="ANR" strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
            {[["Crash","var(--red-text)"],["ANR","var(--amber)"]].map(([l,c]) => (
              <span key={l} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 2, background: c, display: "inline-block", borderRadius: 1 }} />{l}
              </span>
            ))}
          </div>
        </div>

        {/* Installs/Uninstalls */}
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>Installs vs Uninstalls · 14d</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={GP_INSTALLS} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={6} barGap={2}>
              <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                interval={Math.floor(GP_INSTALLS.length / 5)} />
              <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${(v/1000).toFixed(1)}K`, ""]} />
              <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
              <Bar dataKey="installs"   fill="#34D399" radius={[2,2,0,0]} name="Installs" />
              <Bar dataKey="uninstalls" fill="var(--red-text)" opacity={0.7} radius={[2,2,0,0]} name="Uninstalls" />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
            {[["Installs","#34D399"],["Uninstalls","var(--red-text)"]].map(([l,c]) => (
              <span key={l} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 8, background: c, display: "inline-block", borderRadius: 2 }} />{l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── App Store Tab ────────────────────────────────────────────────────────────
function AppStoreTab() {
  const [reviewFilter, setReviewFilter] = useState<number | "all">("all");

  const filtered = reviewFilter === "all"
    ? ASC_REVIEWS
    : ASC_REVIEWS.filter((r) => r.rating === reviewFilter);

  const dist = [5,4,3,2,1].map((s) => ({
    stars: s,
    count: ASC_REVIEWS.filter((r) => r.rating === s).length,
    pct: Math.round((ASC_REVIEWS.filter((r) => r.rating === s).length / ASC_REVIEWS.length) * 100),
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionHeader title="App Store Connect" badge="iOS" />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        <StatCard label="Average Rating" value="4.4" delta={0.1}  sub="App Store avg"   icon={<Star style={{width:12,height:12}}/>} />
        <StatCard label="Total Ratings"  value="1.2M" delta={3.4} deltaUnit="%" sub="30d" icon={<Star style={{width:12,height:12}}/>} />
        <StatCard label="Installs (30d)" value="520K" delta={5.1} deltaUnit="%" sub="new installs" icon={<Download style={{width:12,height:12}}/>} />
        <StatCard label="Reviews (7d)"   value="342"  delta={12}  deltaUnit="%" sub="new reviews" icon={<Apple style={{width:12,height:12}}/>} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 14 }}>
        {/* Rating breakdown */}
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 4 }}>Rating Distribution</p>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 14 }}>
            <span style={{ fontSize: "36px", fontWeight: 800, color: "var(--text-1)", letterSpacing: "-0.04em" }}>4.4</span>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <Stars rating={4} />
              <span style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>out of 5</span>
            </div>
          </div>
          {dist.map(({ stars, pct }) => (
            <div key={stars} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <span style={{ fontSize: "10px", color: "var(--text-3)", width: 8, textAlign: "right" }}>{stars}</span>
              <Star style={{ width: 9, height: 9, fill: "#F59E0B", color: "#F59E0B", flexShrink: 0 }} />
              <div style={{ flex: 1, height: 5, background: "var(--surface-3)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: stars >= 4 ? "#34D399" : stars === 3 ? "var(--amber)" : "var(--red-text)", borderRadius: 3 }} />
              </div>
              <span style={{ fontSize: "10px", color: "var(--text-3)", width: 28, textAlign: "right" }}>{pct}%</span>
            </div>
          ))}
        </div>

        {/* Recent reviews */}
        <div style={{ ...CARD, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>Recent Reviews</p>
            <div style={{ display: "flex", gap: 4 }}>
              {(["all",5,4,3,2,1] as (number | "all")[]).map((f) => (
                <button key={f} onClick={() => setReviewFilter(f)} style={{
                  padding: "2px 7px", borderRadius: 4, fontSize: "10px", cursor: "pointer",
                  background: reviewFilter === f ? "var(--surface-3)" : "transparent",
                  border: `1px solid ${reviewFilter === f ? "var(--border-strong)" : "var(--border)"}`,
                  color: reviewFilter === f ? "var(--text-1)" : "var(--text-3)",
                }}>
                  {f === "all" ? "All" : `${f}★`}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.slice(0, 5).map((r) => (
              <div key={r.id} style={{ padding: "8px 10px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <Stars rating={r.rating} />
                  <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-1)", flex: 1 }}>{r.title}</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{r.date}</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)", background: "var(--surface-3)", padding: "1px 5px", borderRadius: 3 }}>{r.territory}</span>
                </div>
                <p style={{ fontSize: "11px", color: "var(--text-2)", lineHeight: 1.5, margin: 0 }}>{r.body}</p>
              </div>
            ))}
            {filtered.length === 0 && (
              <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>No reviews for selected rating</p>
            )}
          </div>
        </div>
      </div>

      {/* Rating trend */}
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>App Store Rating Trend · 14d</p>
        <ResponsiveContainer width="100%" height={120}>
          <LineChart data={ASC_RATINGS_TREND} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <XAxis dataKey="day" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
              interval={Math.floor(ASC_RATINGS_TREND.length / 5)} />
            <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
              domain={[3.5, 5]} tickFormatter={(v) => `${v}★`} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}★`, "Rating"]} />
            <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
            <Line type="monotone" dataKey="rating" stroke="#F59E0B" dot={false} strokeWidth={2} name="Rating" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

