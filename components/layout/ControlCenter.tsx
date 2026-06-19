"use client";

import React, { useState, useEffect } from "react";
import {
  LayoutDashboard, ToggleLeft, Rss, Youtube, FileSpreadsheet,
  TrendingUp, Download, Target, Paintbrush, Bug,
  Plus, Trash2, ChevronUp, ChevronDown, Save, RotateCcw, AlertTriangle,
  HelpCircle, Check, X, ExternalLink, Copy, RefreshCw, ArrowLeft, Sparkles, Eye, EyeOff,
  ClipboardList, Gamepad2, Database,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useSnowflakeKPIs } from "@/hooks/useSnowflakeKPIs";
import { useIndustryFeed } from "@/hooks/useIndustryFeed";
import { useReddit } from "@/hooks/useReddit";
import type {
  CoverageSource, Competitor, HomeWidget, TabConfig,
  SourceType, SourceCategory, CompetitorCategory, PlanMetric, TimeGrain, VarianceView,
  CopilotSettings, AIProvider, WBRFieldMap, GoogleSheetsSettings, GameSettings,
} from "@/lib/appSettings";
import { genId, DEFAULT_SETTINGS, SETTINGS_KEY, AI_MODELS } from "@/lib/appSettings";
import type { VintageStore } from "@/lib/types";

// ── Types ─────────────────────────────────────────────────────────────────────

type Section =
  | "home" | "tabs" | "sources" | "youtube" | "forecasts"
  | "planactual" | "exports" | "competitors" | "game" | "ui" | "copilot" | "wbr" | "debug" | "queries";

// ── Style helpers ─────────────────────────────────────────────────────────────

const S: Record<string, React.CSSProperties> = {
  card: {
    background: "var(--surface-1)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: "16px 18px",
    marginBottom: 12,
  },
  label: {
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--text-3)",
    marginBottom: 4,
  },
  input: {
    background: "var(--surface-3)",
    border: "1px solid var(--border-strong)",
    borderRadius: 6,
    padding: "5px 9px",
    fontSize: "12px",
    color: "var(--text-1)",
    width: "100%",
    outline: "none",
    colorScheme: "dark",
  },
  select: {
    background: "var(--surface-3)",
    border: "1px solid var(--border-strong)",
    borderRadius: 6,
    padding: "5px 9px",
    fontSize: "12px",
    color: "var(--text-1)",
    outline: "none",
    colorScheme: "dark",
    cursor: "pointer",
  },
  btnPrimary: {
    background: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "6px 14px",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  btnGhost: {
    background: "var(--surface-3)",
    color: "var(--text-2)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "5px 12px",
    fontSize: "12px",
    cursor: "pointer",
  },
  btnDanger: {
    background: "rgba(239,68,68,0.12)",
    color: "#f87171",
    border: "1px solid rgba(239,68,68,0.25)",
    borderRadius: 6,
    padding: "5px 12px",
    fontSize: "12px",
    cursor: "pointer",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 0",
    borderBottom: "1px solid var(--border)",
  },
};

// ── Micro-components ──────────────────────────────────────────────────────────

function Tip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", marginLeft: 4 }}>
      <HelpCircle
        style={{ width: 12, height: 12, color: "var(--text-3)", cursor: "help" }}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      />
      {show && (
        <span style={{
          position: "absolute", left: 18, top: -4, zIndex: 200,
          background: "var(--surface-2)", border: "1px solid var(--border-strong)",
          borderRadius: 6, padding: "6px 10px", fontSize: "11px",
          color: "var(--text-2)", maxWidth: 260, whiteSpace: "pre-wrap",
          boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
        }}>
          {text}
        </span>
      )}
    </span>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      style={{
        width: 34, height: 18, borderRadius: 9, border: "none", cursor: "pointer",
        background: on ? "var(--accent)" : "var(--surface-3)",
        position: "relative", flexShrink: 0, transition: "background 0.2s",
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? 16 : 2,
        width: 14, height: 14, borderRadius: "50%", background: "#fff",
        transition: "left 0.2s",
      }} />
    </button>
  );
}

function Toast({ msg, onClose }: { msg: string; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{
      position: "fixed", bottom: 24, right: 24, zIndex: 999,
      background: "var(--surface-2)", border: "1px solid var(--border-strong)",
      borderRadius: 8, padding: "10px 16px", fontSize: "12px",
      color: "var(--text-1)", boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", gap: 8,
    }}>
      <Check style={{ width: 13, height: 13, color: "#34d399" }} /> {msg}
    </div>
  );
}

function SectionHead({ title, tip, action }: { title: string; tip?: string; action?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 16 }}>
      <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--text-1)", margin: 0 }}>{title}</h2>
      {tip && <Tip text={tip} />}
      {action && <div style={{ marginLeft: "auto" }}>{action}</div>}
    </div>
  );
}

function BtnGroup<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {options.map(o => (
        <button key={o.id} onClick={() => onChange(o.id)} style={{
          padding: "5px 12px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
          borderColor: value === o.id ? "var(--accent)" : "var(--border)",
          background: value === o.id ? "rgba(91,92,246,0.15)" : "var(--surface-3)",
          color: value === o.id ? "var(--accent)" : "var(--text-2)",
          fontWeight: value === o.id ? 600 : 400,
        }}>{o.label}</button>
      ))}
    </div>
  );
}

// ── Section: Home Controls ────────────────────────────────────────────────────

function HomeSection({ widgets, onChange }: { widgets: HomeWidget[]; onChange: (w: HomeWidget[]) => void }) {
  const sorted = [...widgets].sort((a, b) => a.order - b.order);
  const move = (idx: number, dir: -1 | 1) => {
    const arr = [...sorted];
    const t = idx + dir;
    if (t < 0 || t >= arr.length) return;
    [arr[idx], arr[t]] = [arr[t], arr[idx]];
    onChange(arr.map((w, i) => ({ ...w, order: i })));
  };
  return (
    <>
      <SectionHead title="Home Page Controls" tip="Controls which widgets appear on the PM Command Center home page. Drag or use ↑↓ to reorder." />
      <div style={S.card}>
        {sorted.map((w, i) => (
          <div key={w.id} style={S.row}>
            <Toggle on={w.enabled} onChange={v => onChange(widgets.map(x => x.id === w.id ? { ...x, enabled: v } : x))} />
            <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>{w.label}</span>
            <div style={{ display: "flex", gap: 3 }}>
              <button onClick={() => move(i, -1)} style={{ ...S.btnGhost, padding: "3px 6px" }} title="Move up"><ChevronUp style={{ width: 12, height: 12 }} /></button>
              <button onClick={() => move(i, 1)}  style={{ ...S.btnGhost, padding: "3px 6px" }} title="Move down"><ChevronDown style={{ width: 12, height: 12 }} /></button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Section: Tab Kill Switches ────────────────────────────────────────────────

function TabsSection({ tabs, onChange }: { tabs: TabConfig[]; onChange: (t: TabConfig[]) => void }) {
  return (
    <>
      <SectionHead title="Modules / Tab Kill Switches" tip="Use this to temporarily hide modules. Disabled tabs disappear from navigation but settings are preserved." />
      <div style={S.card}>
        {tabs.map(tab => (
          <div key={tab.id} style={S.row}>
            <Toggle on={tab.enabled} onChange={v => onChange(tabs.map(t => t.id === tab.id ? { ...t, enabled: v } : t))} />
            <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>{tab.label}</span>
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontFamily: "monospace" }}>{tab.href}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Section: Coverage Sources ─────────────────────────────────────────────────

const BLANK_SRC: Omit<CoverageSource, "id"> = { name: "", type: "RSS", url: "", category: "Gaming", enabled: true, priority: "normal", refreshHz: "daily", notes: "" };
const SRC_TYPES: SourceType[]    = ["RSS", "API", "Manual", "Web"];
const SRC_CATS: SourceCategory[] = ["Gaming", "Mobile", "Industry", "Competitor", "Finance", "Social", "Other"];
const PRI_COLORS: Record<string, string> = { high: "#34d399", normal: "#f59e0b", low: "var(--text-3)" };

const SOURCE_PLACEHOLDERS: Partial<Record<keyof typeof BLANK_SRC, string>> = {
  name: "e.g. Polygon, IGN, GameSpot, Pocket Gamer",
  url:  "e.g. https://www.polygon.com/rss/index.xml",
  notes: "Optional — e.g. Mobile-focused, check weekly",
};

function SourcesSection({ sources, onChange }: { sources: CoverageSource[]; onChange: (s: CoverageSource[]) => void }) {
  const [editId, setEditId] = useState<string | "new" | null>(null);
  const [draft, setDraft]   = useState<Omit<CoverageSource, "id">>(BLANK_SRC);

  const startAdd  = () => { setEditId("new"); setDraft(BLANK_SRC); };
  const startEdit = (s: CoverageSource) => { const { id: _, ...r } = s; setEditId(s.id); setDraft(r); };
  const cancel    = () => { setEditId(null); setDraft(BLANK_SRC); };
  const commit    = () => {
    if (!draft.name || !draft.url) return;
    if (editId === "new") onChange([...sources, { ...draft, id: genId() }]);
    else if (editId)      onChange(sources.map(s => s.id === editId ? { ...draft, id: editId } : s));
    cancel();
  };

  const field = (k: keyof typeof BLANK_SRC, label: string) => (
    <div key={k}>
      <p style={S.label as React.CSSProperties}>{label}</p>
      <input style={S.input} placeholder={SOURCE_PLACEHOLDERS[k] ?? ""} value={String(draft[k] ?? "")}
        onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))} />
    </div>
  );

  return (
    <>
      <SectionHead title="Coverage Sources" tip="Paste RSS feed URL, API endpoint, or source homepage depending on type. Accepts RSS, REST APIs, manual entries." action={
        <button style={S.btnPrimary} onClick={startAdd}><span style={{ display: "flex", alignItems: "center", gap: 5 }}><Plus style={{ width: 11, height: 11 }} />Add Source</span></button>
      } />

      {editId && (
        <div style={{ ...S.card, borderColor: "var(--accent)", marginBottom: 16 }}>
          <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent)", marginBottom: 12 }}>{editId === "new" ? "New Source" : "Edit Source"}</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {field("name", "Source Name")}
            {field("url",  "Feed URL")}
            <div>
              <p style={S.label as React.CSSProperties}>Type</p>
              <select style={S.select} value={draft.type} onChange={e => setDraft(d => ({ ...d, type: e.target.value as SourceType }))}>
                {SRC_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Category</p>
              <select style={S.select} value={draft.category} onChange={e => setDraft(d => ({ ...d, category: e.target.value as SourceCategory }))}>
                {SRC_CATS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Priority</p>
              <select style={S.select} value={draft.priority} onChange={e => setDraft(d => ({ ...d, priority: e.target.value as "high"|"normal"|"low" }))}>
                {["high","normal","low"].map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Refresh</p>
              <select style={S.select} value={draft.refreshHz} onChange={e => setDraft(d => ({ ...d, refreshHz: e.target.value as "realtime"|"hourly"|"daily"|"manual" }))}>
                {["realtime","hourly","daily","manual"].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <p style={S.label as React.CSSProperties}>Notes (optional)</p>
              <input style={S.input} placeholder="e.g. Mobile-focused, check weekly" value={draft.notes} onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))} />
            </div>
          </div>
          <div style={{ marginTop: 10, padding: "8px 10px", background: "var(--surface-2)", borderRadius: 6, fontSize: "11px", color: "var(--text-3)", lineHeight: 1.7 }}>
            <strong style={{ color: "var(--text-2)" }}>URL format examples:</strong><br />
            RSS → <code>https://www.polygon.com/rss/index.xml</code><br />
            RSS → <code>https://feeds.feedburner.com/ign/all</code><br />
            RSS → <code>https://www.pocketgamer.com/rss/</code><br />
            API → <code>https://newsapi.org/v2/everything?q=mobile+gaming&apiKey=...</code>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button style={S.btnPrimary} onClick={commit}>Save</button>
            <button style={S.btnGhost}   onClick={cancel}>Cancel</button>
          </div>
        </div>
      )}

      <div style={S.card}>
        {sources.length === 0 && <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No sources configured.</p>}
        {sources.map(s => (
          <div key={s.id} style={S.row}>
            <Toggle on={s.enabled} onChange={v => onChange(sources.map(x => x.id === s.id ? { ...x, enabled: v } : x))} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: "13px", color: "var(--text-1)" }}>{s.name}</span>
              <span style={{ fontSize: "10px", color: "var(--text-3)", marginLeft: 8 }}>{s.url.length > 55 ? s.url.slice(0, 55) + "…" : s.url}</span>
            </div>
            <span style={{ fontSize: "9px", fontWeight: 700, background: "var(--surface-3)", borderRadius: 4, padding: "2px 6px", color: "var(--text-2)" }}>{s.type}</span>
            <span style={{ fontSize: "9px", fontWeight: 700, color: PRI_COLORS[s.priority] }}>{s.priority}</span>
            <button style={{ ...S.btnGhost, padding: "3px 8px", fontSize: "11px" }} onClick={() => startEdit(s)}>Edit</button>
            <button style={{ ...S.btnDanger, padding: "3px 8px" }} onClick={() => onChange(sources.filter(x => x.id !== s.id))}><Trash2 style={{ width: 10, height: 10 }} /></button>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Section: YouTube ──────────────────────────────────────────────────────────

type YTSettings = typeof DEFAULT_SETTINGS["youtubeSettings"];

function YouTubeSection({ yt, onChange }: { yt: YTSettings; onChange: (y: YTSettings) => void }) {
  const [newCh, setNewCh] = useState(""); const [newBl, setNewBl] = useState(""); const [newKw, setNewKw] = useState("");

  const addTo = (key: "trustedChannels"|"blockedChannels"|"blockedKeywords", val: string, reset: () => void) => {
    if (!val.trim()) return;
    onChange({ ...yt, [key]: [...yt[key], val.trim()] });
    reset();
  };

  return (
    <>
      <SectionHead title="YouTube Feed Controls" tip="Tune video recommendation quality without editing code." />
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Toggles</p>
        {([["enabled","YouTube Feed Enabled"],["trustedOnly","Show Trusted Channels Only"],["showCurated","Show Curated Videos"],["showDiscovered","Show Discovered Videos"],["hideLowConfidence","Hide Low-Confidence Videos"]] as const).map(([k,l]) => (
          <div key={k} style={S.row}><Toggle on={Boolean(yt[k])} onChange={v => onChange({ ...yt, [k]: v })} /><span style={{ fontSize: "13px", color: "var(--text-1)" }}>{l}</span></div>
        ))}
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Thresholds (0–1)</p>
        {([["mainFeedThreshold","Main Feed"],["unknownChannelThreshold","Unknown Channel"],["liveOpsThreshold","Live Ops"]] as const).map(([k,l]) => (
          <div key={k} style={{ paddingBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
              <span style={{ fontSize: "12px", color: "var(--text-1)" }}>{l} Threshold</span>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--accent)" }}>{yt[k]}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={yt[k]}
              onChange={e => onChange({ ...yt, [k]: parseFloat(e.target.value) })}
              style={{ width: "100%", accentColor: "var(--accent)" }} />
          </div>
        ))}
        {([["minViewsUnknown","Min Views (Unknown)"],["maxVideosDisplayed","Max Videos Displayed"]] as const).map(([k,l]) => (
          <div key={k} style={{ ...S.row, gap: 10 }}>
            <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>{l}</span>
            <input type="number" value={yt[k]} onChange={e => onChange({ ...yt, [k]: parseInt(e.target.value) || 0 })}
              style={{ ...S.input, width: 80, textAlign: "right" }} />
          </div>
        ))}
      </div>
      {([
        ["trustedChannels", "Trusted Channels",  "@NeedForSpeed  or  UCxxxxxxxxxxxxxx", newCh, setNewCh],
        ["blockedChannels",  "Blocked Channels",  "@ChannelHandle  or  UCxxxxxxxxxxxxxx", newBl, setNewBl],
        ["blockedKeywords",  "Blocked Keywords",  "e.g. clickbait, rumour, unboxing",    newKw, setNewKw],
      ] as const).map(([key, label, ph, val, setVal]) => (
        <div style={S.card} key={key}>
          <p style={S.label as React.CSSProperties}>{label}</p>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input style={S.input} placeholder={ph} value={val} onChange={e => setVal(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") addTo(key, val, () => setVal("")); }} />
            <button style={S.btnPrimary} onClick={() => addTo(key, val, () => setVal(""))}>Add</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {yt[key].map(v => (
              <span key={v} style={{ display: "flex", alignItems: "center", gap: 4, background: "var(--surface-3)", borderRadius: 5, padding: "2px 8px", fontSize: "11px", color: "var(--text-2)" }}>
                {v}<button onClick={() => onChange({ ...yt, [key]: (yt[key] as string[]).filter(x => x !== v) })} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 0, fontSize: 13 }}>×</button>
              </span>
            ))}
            {yt[key].length === 0 && <span style={{ fontSize: "11px", color: "var(--text-3)" }}>None</span>}
          </div>
        </div>
      ))}
      <div style={{ padding: "8px 10px", background: "var(--surface-2)", borderRadius: 6, fontSize: "11px", color: "var(--text-3)", lineHeight: 1.7 }}>
        <strong style={{ color: "var(--text-2)" }}>Channel format:</strong> Use <code>@handle</code> (e.g. <code>@NeedForSpeed</code>) or YouTube Channel ID (e.g. <code>UCxxxxxxxxxxxxxxxx</code>).<br/>
        Find Channel ID: open channel page → View Source → search <code>&quot;channelId&quot;</code>. Or use ytidentifier.com.
      </div>
    </>
  );
}

function ForecastsSection() {
  const [vintages, setVintages] = useState<VintageStore | null>(null);
  useEffect(() => {
    // Load from server first, fall back to localStorage
    fetch("/api/forecast-store", { cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then((data: VintageStore | null) => {
        if (data && Object.keys(data).length) { setVintages(data); return; }
        try { const r = localStorage.getItem("PvZ 2-forecast-vintages-v1"); if (r) setVintages(JSON.parse(r)); } catch { /* noop */ }
      })
      .catch(() => {
        try { const r = localStorage.getItem("PvZ 2-forecast-vintages-v1"); if (r) setVintages(JSON.parse(r)); } catch { /* noop */ }
      });
  }, []);
  const del = (k: keyof VintageStore) => {
    if (!vintages || !confirm("Delete this forecast file?")) return;
    const u = { ...vintages }; delete u[k];
    // Delete from server + localStorage
    fetch("/api/forecast-store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(u) }).catch(() => {});
    try { localStorage.setItem("PvZ 2-forecast-vintages-v1", JSON.stringify(u)); } catch { /* noop */ }
    setVintages(u);
  };
  const order: (keyof VintageStore)[] = ["march","july","october","january"];
  const active = order.find(k => vintages?.[k]);
  return (
    <>
      <SectionHead title="Forecast / Estimate Files" tip="Upload forecast files on the Forecast page. Manage uploaded vintages here." />
      <div style={{ ...S.card, background: "rgba(91,92,246,0.07)", borderColor: "rgba(91,92,246,0.3)" }}>
        <p style={{ fontSize: "12px", color: "var(--text-2)" }}>
          To upload a new forecast file, go to the{" "}
          <a href="/forecast" style={{ color: "var(--accent)", textDecoration: "underline" }}>Forecast page <ExternalLink style={{ width: 10, height: 10, display: "inline" }} /></a>{" "}
          and use the <strong>Manage Estimates</strong> tab.
        </p>
      </div>
      <div style={S.card}>
        {(!vintages || !order.some(k => vintages[k])) && (
          <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No forecast files uploaded yet.</p>
        )}
        {order.filter(k => vintages?.[k]).map(k => {
          const f = vintages![k]!;
          return (
            <div key={k} style={{ ...S.row, padding: "10px 0" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-1)" }}>{f.vintageLabel}</span>
                  {k === active && <span style={{ fontSize: "9px", background: "rgba(52,211,153,0.15)", color: "#34d399", borderRadius: 4, padding: "2px 7px", fontWeight: 700 }}>ACTIVE</span>}
                </div>
                <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                  {f.fileName} · Uploaded {new Date(f.uploadedAt).toLocaleDateString()} · {f.cforecastRows?.length ?? 0} rows
                </span>
              </div>
              <button style={{ ...S.btnDanger, padding: "4px 10px" }} onClick={() => del(k)}><Trash2 style={{ width: 11, height: 11 }} /></button>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Section: Plan vs Actual ───────────────────────────────────────────────────

type PASettings = typeof DEFAULT_SETTINGS["planActual"];
const ALL_METRICS: { id: PlanMetric; label: string }[] = [
  { id: "dau",          label: "DAU"           },
  { id: "totalRevenue", label: "Total Revenue"  },
  { id: "mtxRevenue",   label: "MTX Revenue"   },
  { id: "adRevenue",    label: "Ad Revenue"    },
  { id: "installs",     label: "Installs"      },
  { id: "conversion",   label: "Conversion"    },
  { id: "arpdau",       label: "ARPDAU"        },
  { id: "spenders",     label: "Spenders"      },
];

function PlanActualSection({ pa, onChange }: { pa: PASettings; onChange: (v: PASettings) => void }) {
  const tog = (id: PlanMetric) => {
    const has = pa.selectedMetrics.includes(id);
    onChange({ ...pa, selectedMetrics: has ? pa.selectedMetrics.filter(m => m !== id) : [...pa.selectedMetrics, id] });
  };
  const togV = (k: string) => {
    const has = pa.activeVintages.includes(k);
    onChange({ ...pa, activeVintages: has ? pa.activeVintages.filter(v => v !== k) : [...pa.activeVintages, k] });
  };
  return (
    <>
      <SectionHead title="Plan vs Actual Controls" tip="Choose which forecast versions should be compared against actual performance." />
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Metrics</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
          {ALL_METRICS.map(m => {
            const sel = pa.selectedMetrics.includes(m.id);
            return (
              <button key={m.id} onClick={() => tog(m.id)} style={{
                padding: "5px 11px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
                borderColor: sel ? "var(--accent)" : "var(--border)",
                background: sel ? "rgba(91,92,246,0.15)" : "var(--surface-3)",
                color: sel ? "var(--accent)" : "var(--text-2)", fontWeight: sel ? 600 : 400,
              }}>{m.label}</button>
            );
          })}
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Time Grain</p>
        <div style={{ marginTop: 6 }}>
          <BtnGroup<TimeGrain> value={pa.timeGrain} onChange={v => onChange({ ...pa, timeGrain: v })}
            options={[{ id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" }]} />
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Variance View</p>
        <div style={{ marginTop: 6 }}>
          <BtnGroup<VarianceView> value={pa.varianceView} onChange={v => onChange({ ...pa, varianceView: v })}
            options={[{ id: "absolute", label: "Absolute" }, { id: "percentage", label: "Percentage" }, { id: "both", label: "Both" }]} />
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Active Vintages (shown on charts)</p>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
          {["march","july","october","january"].map(k => {
            const sel = pa.activeVintages.includes(k);
            return (
              <button key={k} onClick={() => togV(k)} style={{
                padding: "5px 12px", borderRadius: 5, fontSize: "11px", cursor: "pointer", border: "1px solid",
                borderColor: sel ? "var(--accent)" : "var(--border)",
                background: sel ? "rgba(91,92,246,0.15)" : "var(--surface-3)",
                color: sel ? "var(--accent)" : "var(--text-2)", fontWeight: sel ? 600 : 400,
              }}>{k.charAt(0).toUpperCase() + k.slice(1)}</button>
            );
          })}
        </div>
      </div>
      <div style={S.card}>
        <div style={S.row}>
          <Toggle on={pa.showActuals} onChange={v => onChange({ ...pa, showActuals: v })} />
          <span style={{ fontSize: "13px", color: "var(--text-1)" }}>Always show actuals line</span>
        </div>
      </div>
    </>
  );
}

// ── Section: Export Center ────────────────────────────────────────────────────

function ExportsSection() {
  const [toast, setToast] = useState("");
  const { rows, columns: cols } = useSnowflakeKPIs();
  const { articles } = useIndustryFeed();
  const { posts } = useReddit(20);

  const [selectedFmts, setSelectedFmts] = useState<Record<string, string>>({
    yesterday: "clipboard", weekly: "markdown", coverage: "csv",
    pa: "csv", videos: "markdown", reddit: "clipboard",
  });

  const toClip = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label} — copied ✓`);
    } catch {
      setToast("Clipboard unavailable in this browser");
    }
  };

  const dlFile = (content: string, filename: string, mime = "text/csv") => {
    const blob = new Blob([content], { type: mime });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    setToast(`${filename} — downloaded ✓`);
  };

  const handleExport = (id: string) => {
    const fmt    = selectedFmts[id] ?? "clipboard";
    const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
    const latest = sorted[0];
    const today  = latest?.date ?? new Date().toISOString().slice(0, 10);

    switch (id) {
      case "yesterday": {
        const KPI_LABELS: Record<string, string> = {
          dau: "DAU", mtx_revenue: "MTX Revenue", spenders: "Spenders",
          installs: "Installs", conversion: "Conversion", mtx_arpu: "MTX ARPU",
        };
        const lines = cols.map(col => {
          const val = latest?.metrics[col];
          const label = KPI_LABELS[col] ?? col;
          return val !== undefined ? `${label}: ${typeof val === "number" ? val.toLocaleString() : val}` : null;
        }).filter(Boolean);
        const text = `PvZ 2 Daily Metrics — ${today}\n${"─".repeat(36)}\n${lines.join("\n")}`;
        if (fmt === "csv") {
          const csv = ["Metric,Value", ...cols.map(c => `${c},${latest?.metrics[c] ?? ""}`)].join("\n");
          dlFile(csv, `PvZ 2-metrics-${today}.csv`);
        } else {
          toClip(text, "Yesterday Metrics");
        }
        break;
      }
      case "coverage": {
        if (fmt === "csv") {
          const csv = ["Title,Source,Date,URL", ...articles.map(a =>
            `"${a.title.replace(/"/g, '""')}","${a.sourceName}","${a.pubDate ?? ""}","${a.url}"`
          )].join("\n");
          dlFile(csv, `PvZ 2-coverage-${today}.csv`);
        } else {
          const md = [`# PvZ 2 Coverage Digest — ${today}`, "",
            ...articles.slice(0, 20).map(a => `- **${a.sourceName}**: [${a.title}](${a.url})`)
          ].join("\n");
          toClip(md, "Coverage Digest");
        }
        break;
      }
      case "reddit": {
        if (fmt === "csv") {
          const csv = ["Score,Title,Flair,URL", ...posts.slice(0, 30).map(p =>
            `${p.score},"${(p.title || "").replace(/"/g, '""')}","${p.link_flair_text || ""}","${p.url}"`
          )].join("\n");
          dlFile(csv, `PvZ 2-reddit-${today}.csv`);
        } else {
          const md = [`# PvZ 2 Reddit — Top Posts (${today})`, "",
            ...posts.slice(0, 15).map(p => `- **${p.score} pts**: [${p.title}](${p.url})`)
          ].join("\n");
          toClip(md, "Reddit Insights");
        }
        break;
      }
      case "weekly": {
        const kpiLines = cols.slice(0, 8).map(col => {
          const val = latest?.metrics[col];
          return val !== undefined ? `- **${col}**: ${val.toLocaleString()}` : null;
        }).filter(Boolean);
        const md = [
          `# PvZ 2 Weekly PM Review — ${today}`,
          "",
          "## Key KPIs (Latest Day)",
          ...kpiLines,
          "",
          "## Top Community Posts",
          ...posts.slice(0, 5).map(p => `- [${p.title}](${p.url}) (${p.score} pts)`),
          "",
          "## Recent Coverage",
          ...articles.slice(0, 5).map(a => `- **${a.sourceName}**: ${a.title}`),
        ].join("\n");
        toClip(md, "Weekly PM Review");
        break;
      }
      case "pa": {
        const vtStr = localStorage.getItem("PvZ 2-forecast-vintages-v1");
        if (!vtStr) { setToast("No forecast file uploaded yet"); return; }
        try {
          const vt = JSON.parse(vtStr);
          const active = (["march","july","october","january"] as const).find(k => vt[k]);
          if (!active) { setToast("No active forecast vintage"); return; }
          const rows2 = (vt[active].cforecastRows ?? []) as Array<Record<string, unknown>>;
          const csv = ["date,mtxRevenue,adRevenue,totalRevenue,dau",
            ...rows2.slice(0, 400).map((r: Record<string, unknown>) =>
              `${r.date},${r.mtxRevenue ?? ""},${r.adRevenue ?? ""},${r.totalRevenue ?? ""},${r.dau ?? ""}`
            )
          ].join("\n");
          dlFile(csv, `PvZ 2-plan-vs-actual-${today}.csv`);
        } catch { setToast("Could not read forecast data"); }
        break;
      }
      default:
        setToast(`${id} export not yet implemented`);
    }
  };

  const PRESETS = [
    { id: "yesterday", label: "Yesterday Metrics Summary", formats: ["clipboard","csv"]      },
    { id: "weekly",    label: "Weekly PM Review",          formats: ["markdown","clipboard"]  },
    { id: "coverage",  label: "Coverage Digest",           formats: ["csv","markdown","clipboard"] },
    { id: "pa",        label: "Plan vs Actual (Plan CSV)", formats: ["csv"]                   },
    { id: "reddit",    label: "Reddit Insights",           formats: ["clipboard","csv"]        },
  ];

  return (
    <>
      <SectionHead title="Export Center" tip="Export data or summaries for Slack, email, docs, or weekly reviews." />
      {toast && <Toast msg={toast} onClose={() => setToast("")} />}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Quick Copy</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }}
            onClick={() => handleExport("yesterday")}>
            <Copy style={{ width: 11, height: 11 }} />Copy Yesterday Metrics
          </button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }}
            onClick={() => handleExport("weekly")}>
            <Copy style={{ width: 11, height: 11 }} />Copy Weekly Summary
          </button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }}
            onClick={() => { setSelectedFmts(f => ({ ...f, coverage: "csv" })); handleExport("coverage"); }}>
            <Download style={{ width: 11, height: 11 }} />Download Coverage CSV
          </button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }}
            onClick={() => handleExport("reddit")}>
            <Copy style={{ width: 11, height: 11 }} />Copy Reddit Insights
          </button>
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Export Presets</p>
        {PRESETS.map(p => (
          <div key={p.id} style={S.row}>
            <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>{p.label}</span>
            <select style={{ ...S.select, width: 110, fontSize: "11px" }}
              value={selectedFmts[p.id] ?? p.formats[0]}
              onChange={e => setSelectedFmts(f => ({ ...f, [p.id]: e.target.value }))}>
              {p.formats.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <button style={{ ...S.btnPrimary, padding: "4px 10px", fontSize: "11px" }}
              onClick={() => handleExport(p.id)}>Export</button>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Section: Game & App Settings ─────────────────────────────────────────────

type GameCfg = typeof DEFAULT_SETTINGS["gameSettings"];

function GameSection({ cfg, onChange }: { cfg: GameCfg; onChange: (v: GameCfg) => void }) {
  const set = (k: keyof GameCfg, v: string) => onChange({ ...cfg, [k]: v });
  return (
    <>
      <SectionHead title="Game & App Settings" tip="Core identifiers used across all data integrations — Sensor Tower, Reddit, Redash, and Forecast YTD." />
      <div style={S.card}>
        <p style={{ ...S.label as React.CSSProperties, marginBottom: 10 }}>Game Identity</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Main Game Name <Tip text="Used as the 'Game_name' parameter in Redash queries. Must match exactly what Redash expects." /></p>
            <input style={S.input} value={cfg.mainGameName} placeholder="Plants vs Zombies 2"
              onChange={e => set("mainGameName", e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Reddit Community <Tip text="Subreddit name without 'r/' — e.g. 'PlantsVSZombies'" /></p>
            <input style={S.input} value={cfg.subreddit} placeholder="PlantsVSZombies"
              onChange={e => set("subreddit", e.target.value)} />
          </div>
        </div>
      </div>
      <div style={S.card}>
        <p style={{ ...S.label as React.CSSProperties, marginBottom: 10 }}>Sensor Tower App IDs</p>
        <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 10 }}>Used to fetch downloads &amp; revenue data for your game. Find IDs in the Sensor Tower URL — e.g. sensortower.com/overview/.../597986893</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>iOS App Store ID</p>
            <input style={S.input} value={cfg.gameIosId} placeholder="597986893"
              onChange={e => set("gameIosId", e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Android Package ID</p>
            <input style={S.input} value={cfg.gameAndroidId} placeholder="com.ea.game.pvz2_row"
              onChange={e => set("gameAndroidId", e.target.value)} />
          </div>
        </div>
      </div>
      <div style={S.card}>
        <p style={{ ...S.label as React.CSSProperties, marginBottom: 10 }}>Redash &amp; Forecast</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Default Redash Query ID <Tip text="The Redash query number used for daily actuals. Visible in the Redash URL when viewing a query." /></p>
            <input style={S.input} value={cfg.redashQueryId} placeholder="128"
              onChange={e => set("redashQueryId", e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Forecast YTD Start <Tip text="YYYY-MM-DD — start of the current fiscal year. Used to calculate year-to-date actuals vs plan on the Home dashboard." /></p>
            <input style={S.input} value={cfg.forecastYtdStart} placeholder="2026-03-25" type="date"
              onChange={e => set("forecastYtdStart", e.target.value)} />
          </div>
        </div>
      </div>
    </>
  );
}

// ── Section: Competitors ──────────────────────────────────────────────────────

const BLANK_COMP: Omit<Competitor, "id"> = { name: "", iosId: "", androidId: "", category: "Direct", storeUrl: "", enabled: true, notes: "" };
const COMP_CATS: CompetitorCategory[] = ["Direct","Adjacent","Benchmark","Other"];
const CAT_CLR: Record<CompetitorCategory, string> = { Direct: "#ef4444", Adjacent: "#f59e0b", Benchmark: "#60a5fa", Other: "var(--text-3)" };

function CompetitorsSection({ competitors, onChange }: { competitors: Competitor[]; onChange: (c: Competitor[]) => void }) {
  const [editId, setEditId] = useState<string | "new" | null>(null);
  const [draft, setDraft]   = useState<Omit<Competitor, "id">>(BLANK_COMP);
  const cancel  = () => { setEditId(null); setDraft(BLANK_COMP); };
  const commit  = () => {
    if (!draft.name) return;
    if (editId === "new") onChange([...competitors, { ...draft, id: genId() }]);
    else if (editId)      onChange(competitors.map(c => c.id === editId ? { ...draft, id: editId } : c));
    cancel();
  };
  return (
    <>
      <SectionHead title="Competitors" tip="Add competitors or benchmark games to monitor market and live ops signals." action={
        <button style={S.btnPrimary} onClick={() => { setEditId("new"); setDraft(BLANK_COMP); }}><span style={{ display: "flex", alignItems: "center", gap: 5 }}><Plus style={{ width: 11, height: 11 }} />Add</span></button>
      } />
      {editId && (
        <div style={{ ...S.card, borderColor: "var(--accent)", marginBottom: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <p style={S.label as React.CSSProperties}>Game / App Name</p>
              <input style={S.input} placeholder="e.g. Rush Royale" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Category</p>
              <select style={S.select} value={draft.category} onChange={e => setDraft(d => ({ ...d, category: e.target.value as CompetitorCategory }))}>
                {COMP_CATS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>iOS App Store ID</p>
              <input style={S.input} placeholder="e.g. 1530535873" value={draft.iosId ?? ""} onChange={e => setDraft(d => ({ ...d, iosId: e.target.value }))} />
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Android Package ID</p>
              <input style={S.input} placeholder="e.g. com.my.defense" value={draft.androidId ?? ""} onChange={e => setDraft(d => ({ ...d, androidId: e.target.value }))} />
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Store URL</p>
              <input style={S.input} placeholder="e.g. https://play.google.com/store/apps/details?id=..." value={draft.storeUrl} onChange={e => setDraft(d => ({ ...d, storeUrl: e.target.value }))} />
            </div>
            <div>
              <p style={S.label as React.CSSProperties}>Notes</p>
              <input style={S.input} placeholder="e.g. Main rival, same audience" value={draft.notes} onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))} />
            </div>
          </div>
          <div style={{ marginTop: 10, padding: "8px 10px", background: "var(--surface-2)", borderRadius: 6, fontSize: "11px", color: "var(--text-3)", lineHeight: 1.7 }}>
            <strong style={{ color: "var(--text-2)" }}>Store URL examples:</strong><br/>
            App Store → <code>https://apps.apple.com/app/rush-royale/id1530535873</code><br/>
            Play Store → <code>https://play.google.com/store/apps/details?id=com.my.defense</code>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button style={S.btnPrimary} onClick={commit}>Save</button>
            <button style={S.btnGhost}   onClick={cancel}>Cancel</button>
          </div>
        </div>
      )}
      <div style={S.card}>
        {competitors.length === 0 && <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No competitors added.</p>}
        {competitors.map(c => (
          <div key={c.id} style={S.row}>
            <Toggle on={c.enabled} onChange={v => onChange(competitors.map(x => x.id === c.id ? { ...x, enabled: v } : x))} />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: "13px", color: "var(--text-1)" }}>{c.name}</span>
              {c.storeUrl && <a href={c.storeUrl} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}><ExternalLink style={{ width: 10, height: 10, color: "var(--accent)" }} /></a>}
              <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                {c.iosId    && <span style={{ fontSize: "9px", color: "var(--text-3)" }}>iOS: {c.iosId}</span>}
                {c.androidId && <span style={{ fontSize: "9px", color: "var(--text-3)" }}>Android: {c.androidId}</span>}
              </div>
            </div>
            <span style={{ fontSize: "9px", fontWeight: 700, color: CAT_CLR[c.category], background: "var(--surface-3)", borderRadius: 4, padding: "2px 6px" }}>{c.category}</span>
            <button style={{ ...S.btnGhost, padding: "3px 8px", fontSize: "11px" }} onClick={() => { const { id: _, ...r } = c; setEditId(c.id); setDraft(r); }}>Edit</button>
            <button style={{ ...S.btnDanger, padding: "3px 8px" }} onClick={() => onChange(competitors.filter(x => x.id !== c.id))}><Trash2 style={{ width: 10, height: 10 }} /></button>
          </div>
        ))}
      </div>
    </>
  );
}

// ── Section: UI Preferences ───────────────────────────────────────────────────

type UIPref = typeof DEFAULT_SETTINGS["uiPreferences"];

function UISection({ ui, onChange }: { ui: UIPref; onChange: (v: UIPref) => void }) {
  return (
    <>
      <SectionHead title="UI Preferences" tip="Personalize how the command center looks and behaves." />
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Appearance</p>
        {([["compactMode","Compact Mode"],["showKPISparklines","Show KPI Sparklines"],["animationsEnabled","Animations Enabled"],["sidebarCollapsed","Sidebar Collapsed by Default"]] as const).map(([k,l]) => (
          <div key={k} style={S.row}><Toggle on={Boolean(ui[k])} onChange={v => onChange({ ...ui, [k]: v })} /><span style={{ fontSize: "13px", color: "var(--text-1)" }}>{l}</span></div>
        ))}
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Default Date Range</p>
        <div style={{ marginTop: 6 }}>
          <BtnGroup value={ui.defaultDateRange} onChange={v => onChange({ ...ui, defaultDateRange: v })}
            options={[{ id: "7d", label: "7D" }, { id: "30d", label: "30D" }, { id: "90d", label: "90D" }, { id: "ytd", label: "YTD" }]} />
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Density</p>
        <div style={{ marginTop: 6 }}>
          <BtnGroup value={ui.densityLevel} onChange={v => onChange({ ...ui, densityLevel: v })}
            options={[{ id: "comfortable", label: "Comfortable" }, { id: "compact", label: "Compact" }, { id: "spacious", label: "Spacious" }]} />
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Accent Color</p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
          <input type="color" value={ui.colorAccent} onChange={e => onChange({ ...ui, colorAccent: e.target.value })}
            style={{ width: 36, height: 28, border: "none", background: "none", cursor: "pointer", padding: 0 }} />
          <input style={{ ...S.input, width: 90, fontFamily: "monospace" }} value={ui.colorAccent}
            onChange={e => onChange({ ...ui, colorAccent: e.target.value })} maxLength={7} />
          <div style={{ display: "flex", gap: 4 }}>
            {["#5B5CF6","#10B981","#F59E0B","#EF4444","#3B82F6","#8B5CF6"].map(c => (
              <button key={c} onClick={() => onChange({ ...ui, colorAccent: c })}
                style={{ width: 20, height: 20, borderRadius: "50%", background: c, border: c === ui.colorAccent ? "2px solid #fff" : "2px solid transparent", cursor: "pointer", padding: 0 }} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Section: Debug Tools ──────────────────────────────────────────────────────

type DbgSettings = typeof DEFAULT_SETTINGS["debug"];

function DebugSection({ dbg, onChange }: { dbg: DbgSettings; onChange: (v: DbgSettings) => void }) {
  const [toast, setToast] = useState("");
  const clear = (key: string) => { localStorage.removeItem(key); setToast(`Cleared: ${key}`); };
  const clearDataCache = () => {
    // Import clearAll lazily to avoid SSR issues
    import("@/lib/dataCache").then(({ clearAll }) => {
      clearAll();
      setToast("All in-memory data cache cleared — data will re-fetch on next visit");
    });
  };
  const exportDbg = () => {
    const rpt = {
      timestamp: new Date().toISOString(),
      settings:  JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"),
      forecast:  !!localStorage.getItem("PvZ 2-forecast-vintages-v1"),
      flags:     dbg.featureFlags,
      lsKeys:    Object.keys(localStorage),
    };
    navigator.clipboard.writeText(JSON.stringify(rpt, null, 2)).then(() => setToast("Debug report copied")).catch(() => setToast("Clipboard unavailable"));
  };
  const STATUS_KEYS = [
    { name: "App Settings",       key: SETTINGS_KEY },
    { name: "Forecast Vintages",  key: "PvZ 2-forecast-vintages-v1" },
  ];
  return (
    <>
      <SectionHead title="Debug Tools" tip="Use this to diagnose why a module is not showing expected data." />
      {toast && <Toast msg={toast} onClose={() => setToast("")} />}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Feature Flags</p>
        {Object.entries(dbg.featureFlags).map(([flag, val]) => (
          <div key={flag} style={S.row}>
            <Toggle on={Boolean(val)} onChange={v => onChange({ ...dbg, featureFlags: { ...dbg.featureFlags, [flag]: v } })} />
            <span style={{ fontSize: "13px", color: "var(--text-1)" }}>{flag}</span>
          </div>
        ))}
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Log Level</p>
        <select style={{ ...S.select, marginTop: 6 }} value={dbg.logLevel}
          onChange={e => onChange({ ...dbg, logLevel: e.target.value as DbgSettings["logLevel"] })}>
          {["error","warn","info","debug"].map(l => <option key={l}>{l}</option>)}
        </select>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Actions</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }} onClick={() => clear("yt-cache")}><RefreshCw style={{ width: 11, height: 11 }} />Clear YouTube Cache</button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }} onClick={() => clear("coverage-cache")}><RefreshCw style={{ width: 11, height: 11 }} />Clear Coverage Cache</button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }} onClick={clearDataCache}><RefreshCw style={{ width: 11, height: 11 }} />Clear Data Cache (force re-fetch)</button>
          <button style={{ ...S.btnGhost, display: "flex", alignItems: "center", gap: 5 }} onClick={exportDbg}><Copy style={{ width: 11, height: 11 }} />Export Debug Report</button>
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Local Storage Status</p>
        {STATUS_KEYS.map(a => {
          const ok = typeof window !== "undefined" && !!localStorage.getItem(a.key);
          return (
            <div key={a.key} style={S.row}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: ok ? "#34d399" : "#ef4444", flexShrink: 0 }} />
              <span style={{ fontSize: "12px", color: "var(--text-1)", flex: 1 }}>{a.name}</span>
              <span style={{ fontSize: "10px", color: "var(--text-3)", fontFamily: "monospace" }}>{a.key}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ── Section: PM Copilot ───────────────────────────────────────────────────────

function CopilotSection({ cfg, onChange }: { cfg: CopilotSettings; onChange: (v: CopilotSettings) => void }) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [newPrompt, setNewPrompt] = useState("");

  const models = AI_MODELS[cfg.provider] ?? [];

  async function testConnection() {
    if (!cfg.apiKey.trim()) { setTestResult({ ok: false, msg: "No API key entered." }); return; }
    setTesting(true); setTestResult(null);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: "Reply with exactly: OK" }],
          provider: cfg.provider,
          apiKey: cfg.apiKey,
          model: cfg.model,
          maxTokens: 16,
          temperature: 0,
          systemPrompt: "You are a test. Reply with exactly: OK",
        }),
      });
      const data = await res.json();
      if (res.ok) setTestResult({ ok: true, msg: `Connected ✓  Model responded: "${data.reply?.slice(0, 40)}"` });
      else setTestResult({ ok: false, msg: data.error ?? "Unknown error" });
    } catch (e) {
      setTestResult({ ok: false, msg: String(e) });
    } finally {
      setTesting(false);
    }
  }

  function addPrompt() {
    if (!newPrompt.trim()) return;
    onChange({ ...cfg, suggestedPrompts: [...cfg.suggestedPrompts, newPrompt.trim()] });
    setNewPrompt("");
  }

  function removePrompt(idx: number) {
    onChange({ ...cfg, suggestedPrompts: cfg.suggestedPrompts.filter((_, i) => i !== idx) });
  }

  return (
    <>
      <SectionHead title="PM Copilot" tip="Configure the AI assistant. Provide your API key and select a model. The key is stored locally and sent only to your chosen provider." />

      {/* Enable toggle */}
      <div style={S.card}>
        <div style={S.row}>
          <Toggle on={cfg.enabled} onChange={v => onChange({ ...cfg, enabled: v })} />
          <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>Enable PM Copilot</span>
        </div>
      </div>

      {/* Provider + Model */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>AI Provider <Tip text="Choose your AI provider. You need an API key from that provider's console." /></p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {(["openai", "anthropic", "gemini"] as AIProvider[]).map(p => (
            <button key={p} onClick={() => {
              const defaultModel = AI_MODELS[p][0]?.id ?? "";
              onChange({ ...cfg, provider: p, model: defaultModel });
            }} style={{
              padding: "5px 14px", borderRadius: 5, fontSize: "12px", cursor: "pointer",
              border: `1px solid ${cfg.provider === p ? "var(--accent)" : "var(--border)"}`,
              background: cfg.provider === p ? "rgba(91,92,246,0.12)" : "var(--surface-3)",
              color: cfg.provider === p ? "var(--accent)" : "var(--text-2)",
              fontWeight: cfg.provider === p ? 600 : 400,
            }}>
              {p === "openai" ? "OpenAI" : p === "anthropic" ? "Anthropic" : "Google Gemini"}
            </button>
          ))}
        </div>
        <p style={S.label as React.CSSProperties}>Model</p>
        <select style={{ ...S.select, marginTop: 4, marginBottom: 0 }} value={cfg.model}
          onChange={e => onChange({ ...cfg, model: e.target.value })}>
          {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </div>

      {/* API Key */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>API Key <Tip text="Paste your API key from the provider console. It is stored only in your browser's localStorage and never sent to any server other than the chosen AI provider." /></p>
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <input
            type={showKey ? "text" : "password"}
            value={cfg.apiKey}
            onChange={e => onChange({ ...cfg, apiKey: e.target.value })}
            placeholder={`e.g. sk-... (OpenAI) or sk-ant-... (Anthropic) or AIza... (Gemini)`}
            style={{ ...S.input, flex: 1, fontFamily: cfg.apiKey && !showKey ? "monospace" : "inherit" }}
          />
          <button style={S.btnGhost} onClick={() => setShowKey(v => !v)} title={showKey ? "Hide key" : "Show key"}>
            {showKey ? <EyeOff style={{ width: 13, height: 13 }} /> : <Eye style={{ width: 13, height: 13 }} />}
          </button>
          <button
            style={{ ...S.btnPrimary, display: "flex", alignItems: "center", gap: 5, opacity: testing ? 0.6 : 1 }}
            onClick={testConnection} disabled={testing}
          >
            {testing ? <RefreshCw style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 11, height: 11 }} />}
            {testing ? "Testing…" : "Test"}
          </button>
        </div>
        {testResult && (
          <p style={{ fontSize: "11px", marginTop: 8, color: testResult.ok ? "#34d399" : "#f87171" }}>
            {testResult.msg}
          </p>
        )}
      </div>

      {/* Parameters */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Parameters</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 8 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Max Tokens <Tip text="How long the AI response can be. 256–1024 is typical." /></p>
            <input type="number" min={64} max={2048} step={64} value={cfg.maxTokens}
              onChange={e => onChange({ ...cfg, maxTokens: Number(e.target.value) })}
              style={{ ...S.input, width: "100%" }} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Temperature <Tip text="0 = precise/deterministic, 1 = creative. 0.3–0.5 works well for analysis." /></p>
            <input type="number" min={0} max={1} step={0.05} value={cfg.temperature}
              onChange={e => onChange({ ...cfg, temperature: Number(e.target.value) })}
              style={{ ...S.input, width: "100%" }} />
          </div>
        </div>
      </div>

      {/* Context toggles */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Context Sent to AI <Tip text="Choose which data the AI receives for each query. More context = better answers but higher token usage." /></p>
        {([
          ["includeKPIs",      "Daily KPIs (DAU, Revenue, etc.)"],
          ["includeReddit",    "Reddit Community Posts"],
          ["includeForecast",  "Forecast vs Actuals"],
          ["includeCoverage",  "Industry News Articles"],
        ] as [keyof CopilotSettings, string][]).map(([key, label]) => (
          <div key={key} style={S.row}>
            <Toggle on={Boolean(cfg[key])} onChange={v => onChange({ ...cfg, [key]: v })} />
            <span style={{ fontSize: "13px", color: "var(--text-1)" }}>{label}</span>
          </div>
        ))}
      </div>

      {/* System Prompt Addendum */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Custom System Prompt Addendum <Tip text="Extra instructions added to the AI system prompt. Example: 'Always respond in bullet points.' or 'Focus on monetisation metrics.'" /></p>
        <textarea
          value={cfg.systemPromptAddendum}
          onChange={e => onChange({ ...cfg, systemPromptAddendum: e.target.value })}
          placeholder="e.g. Always reply in bullet points. Prioritise revenue anomalies."
          rows={3}
          style={{ ...S.input, width: "100%", resize: "vertical", fontFamily: "inherit", marginTop: 6 }}
        />
      </div>

      {/* Suggested Prompts */}
      <div style={S.card}>
        <p style={S.label as React.CSSProperties}>Suggested Prompts <Tip text="These appear as quick-tap chips in the PM Copilot panel." /></p>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 10 }}>
          {cfg.suggestedPrompts.map((p, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ flex: 1, fontSize: "12px", color: "var(--text-2)", background: "var(--surface-3)", borderRadius: 5, padding: "4px 8px" }}>{p}</span>
              <button onClick={() => removePrompt(i)} style={{ ...S.btnDanger, padding: "3px 7px" }}>
                <Trash2 style={{ width: 10, height: 10 }} />
              </button>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            value={newPrompt} onChange={e => setNewPrompt(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addPrompt(); }}
            placeholder='e.g. "What drove revenue this week?"'
            style={{ ...S.input, flex: 1 }}
          />
          <button onClick={addPrompt} style={{ ...S.btnPrimary, display: "flex", alignItems: "center", gap: 4 }}>
            <Plus style={{ width: 11, height: 11 }} />Add
          </button>
        </div>
      </div>
    </>
  );
}

// ── Section: Business Review (WBR field map + Google Sheets) ─────────────────

function WBRSection({
  fieldMap, onFieldMap, sheets, onSheets,
}: {
  fieldMap: WBRFieldMap;
  onFieldMap: (v: WBRFieldMap) => void;
  sheets: GoogleSheetsSettings;
  onSheets: (v: GoogleSheetsSettings) => void;
}) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function testSheets() {
    if (!sheets.spreadsheetId || !sheets.serviceAccountEmail || !sheets.serviceAccountKey) {
      setTestResult({ ok: false, msg: "Fill in Spreadsheet ID, Service Account Email, and Private Key first." });
      return;
    }
    setTesting(true); setTestResult(null);
    try {
      const res = await fetch("/api/sheets/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadsheetId: sheets.spreadsheetId,
          sheetName:     sheets.sheetName || "WBR",
          dataRange:     sheets.dataRange   || "B3",
          summaryCell:   sheets.summaryCell || "E1",
          weeks: [
            { weekStart: "2025-01-05", weekEnd: "2025-01-11", installs: 1000, dau: 5000, grossRevenue: 500, arpu: 0.1 },
            { weekStart: "2025-01-12", weekEnd: "2025-01-18", installs: 1100, dau: 5200, grossRevenue: 520, arpu: 0.1 },
          ],
        }),
      });
      const data = await res.json();
      if (res.ok) setTestResult({ ok: true, msg: `Connected ✓  Test row written. Open: ${data.url}` });
      else setTestResult({ ok: false, msg: data.error ?? "Unknown error" });
    } catch (e) {
      setTestResult({ ok: false, msg: String(e) });
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <SectionHead title="Business Review" tip="Configure WBR field mapping and Google Sheets export." />

      {/* WBR Field Mapping */}
      <div style={S.card}>
        <p style={{ ...S.label as React.CSSProperties, marginBottom: 8 }}>
          WBR Field Mapping <Tip text="Map the exact Redash column names to each WBR metric. Leave blank to use auto-detection (tries common names like 'dau', 'installs', 'gross_revenue'). Open the Debug panel on the WBR page to see what columns Redash is returning." />
        </p>
        <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 12 }}>
          If Daily Installs shows 0, check the Debug panel on the Business Review page for actual column names, then enter the exact name here.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Installs column <Tip text="e.g. 'new_installs', 'installs_total'" /></p>
            <input style={S.input} placeholder="auto-detect" value={fieldMap.installs}
              onChange={e => onFieldMap({ ...fieldMap, installs: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>DAU column <Tip text="e.g. 'dau', 'daily_active_users'" /></p>
            <input style={S.input} placeholder="auto-detect" value={fieldMap.dau}
              onChange={e => onFieldMap({ ...fieldMap, dau: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Gross Revenue column <Tip text="e.g. 'gross_revenue', 'daily_revenue'" /></p>
            <input style={S.input} placeholder="auto-detect" value={fieldMap.gross_revenue}
              onChange={e => onFieldMap({ ...fieldMap, gross_revenue: e.target.value })} />
          </div>
        </div>
      </div>

      {/* Google Sheets */}
      <div style={S.card}>
        <div style={{ ...S.row as React.CSSProperties, marginBottom: 12 }}>
          <Toggle on={sheets.enabled} onChange={v => onSheets({ ...sheets, enabled: v })} />
          <span style={{ fontSize: "13px", color: "var(--text-1)", flex: 1 }}>Enable Google Sheets Export</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>
              Spreadsheet ID <Tip text="The ID in the Google Sheets URL: docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit" />
            </p>
            <input style={S.input} placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
              value={sheets.spreadsheetId} onChange={e => onSheets({ ...sheets, spreadsheetId: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>Sheet Tab Name</p>
            <input style={S.input} placeholder="WBR" value={sheets.sheetName}
              onChange={e => onSheets({ ...sheets, sheetName: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>
              Data Start Cell <Tip text="Top-left cell for the 4-row × 2-col data block. Col B = last week, Col C = this week. Row 3 = Installs, 4 = DAU, 5 = Revenue, 6 = ARPU." />
            </p>
            <input style={S.input} placeholder="B3" value={sheets.dataRange ?? "B3"}
              onChange={e => onSheets({ ...sheets, dataRange: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>
              Summary Cell <Tip text="Cell to write week date ranges + export timestamp. Writes a single string like 'Last Week: 26/04-02/05 | This Week: 03/05-09/05 | Exported: 19/05/26'." />
            </p>
            <input style={S.input} placeholder="E1" value={sheets.summaryCell ?? "E1"}
              onChange={e => onSheets({ ...sheets, summaryCell: e.target.value })} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>
              Service Account Email <Tip text="From Google Cloud Console → IAM → Service Accounts. Must have Editor access to the spreadsheet." />
            </p>
            <input style={S.input} placeholder="wbr-export@your-project.iam.gserviceaccount.com"
              value={sheets.serviceAccountEmail} onChange={e => onSheets({ ...sheets, serviceAccountEmail: e.target.value })} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 4 }}>
              Private Key (PEM) <Tip text="The private_key field from your service account JSON file. Starts with -----BEGIN PRIVATE KEY-----" />
            </p>
            <div style={{ display: "flex", gap: 6 }}>
              <input type={showKey ? "text" : "password"} style={{ ...S.input, flex: 1, fontFamily: "monospace", fontSize: "10px" }}
                placeholder="-----BEGIN PRIVATE KEY-----\n..." value={sheets.serviceAccountKey}
                onChange={e => onSheets({ ...sheets, serviceAccountKey: e.target.value })} />
              <button style={S.btnGhost} onClick={() => setShowKey(v => !v)}>
                {showKey ? <EyeOff style={{ width: 13, height: 13 }} /> : <Eye style={{ width: 13, height: 13 }} />}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button style={{ ...S.btnPrimary, display: "flex", alignItems: "center", gap: 5, opacity: testing ? 0.6 : 1 }}
            onClick={testSheets} disabled={testing}>
            {testing ? <RefreshCw style={{ width: 11, height: 11, animation: "spin 1s linear infinite" }} /> : <Check style={{ width: 11, height: 11 }} />}
            {testing ? "Testing…" : "Test Connection"}
          </button>
          <a href="https://console.cloud.google.com/iam-admin/serviceaccounts" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: "11px", color: "var(--accent)", display: "flex", alignItems: "center", gap: 4 }}>
            <ExternalLink style={{ width: 10, height: 10 }} /> Google Cloud Console
          </a>
        </div>
        {testResult && (
          <p style={{ fontSize: "11px", marginTop: 8, color: testResult.ok ? "#34d399" : "#f87171" }}>
            {testResult.msg}
          </p>
        )}

        <div style={{ marginTop: 12, padding: "10px 12px", background: "var(--surface-2)", borderRadius: 6, fontSize: "11px", color: "var(--text-3)", lineHeight: 1.7 }}>
          <strong style={{ color: "var(--text-2)" }}>Setup steps:</strong><br />
          1. <a href="https://console.cloud.google.com/apis/library/sheets.googleapis.com" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>Enable Google Sheets API</a> in Google Cloud<br />
          2. Create a Service Account → generate JSON key<br />
          3. Copy <code>client_email</code> and <code>private_key</code> from the JSON<br />
          4. Share your spreadsheet with the service account email (Editor)<br />
          5. Paste the Spreadsheet ID from the URL above<br />
          6. Click Test Connection to verify
        </div>
      </div>
    </>
  );
}

// ── Sidebar nav config ────────────────────────────────────────────────────────

// ── Queries Section ────────────────────────────────────────────────────────────

const QUERY_DOCS = [
  {
    id: "kpi",
    name: "Daily KPI Metrics",
    file: "hooks/useSnowflakeKPIs.ts",
    desc: "DAU, Installs, Spenders, Revenue, ARPU, Conversion — shown in KPI Overview tab. Runs once on mount.",
    sql: `SELECT\n  START_DATE,\n  SUM(DAU) AS DAU,\n  SUM(INSTALLS) AS INSTALLS,\n  SUM(SPENDERS) AS SPENDERS,\n  SUM(GROSS_REVENUE) AS MTX_REVENUE,\n  CASE WHEN SUM(DAU) > 0 THEN SUM(GROSS_REVENUE) / SUM(DAU) END AS MTX_ARPU,\n  CASE WHEN SUM(DAU) > 0 THEN SUM(SPENDERS) / SUM(DAU) END AS CONVERSION\nFROM LEGACY_PvZ 2.FACT_SUMMARY.DAILY_KPI\nGROUP BY START_DATE\nORDER BY START_DATE DESC`,
  },
  {
    id: "rev-attrib",
    name: "Revenue Attribution",
    file: "hooks/useSnowflakeRevAttrib.ts",
    desc: "Daily revenue by spend category — shown in Revenue Attribution tab.",
    sql: `SELECT\n  PROCESSED_DATE,\n  SPEND_CATEGORY,\n  SUM(GROSS_REVENUE) AS GROSS_REVENUE,\n  SUM(NET_REV) AS NET_REVENUE\nFROM LEGACY_PvZ 2.FACT_SUMMARY.REVENUE_ATTRIBUTION\nGROUP BY PROCESSED_DATE, SPEND_CATEGORY\nORDER BY PROCESSED_DATE DESC, GROSS_REVENUE DESC`,
  },
  {
    id: "lts-master",
    name: "LTS Master Summary",
    file: "hooks/useLTS.ts → useLTSMaster()",
    desc: "All LTS series with car, revenue, participation, completion and flashback attribution.",
    sql: `WITH series_metrics AS (...)\nSELECT sm.SERIES_ID, CAR, CLASS, LTS_TYPE, START_DATE, END_DATE,\n  ELIGIBLE, STARTED, COMPLETED, PARTICIPATION_PCT, COMPLETION_PCT,\n  ORIGINAL_REVENUE, ARPU, ARPC, FLASHBACK_REVENUE, TOTAL_REVENUE_ALL_RUNS,\n  LAST_RAN_IN_UPDATES\nFROM series_metrics sm ... ORDER BY START_DATE DESC`,
  },
  {
    id: "lts-series",
    name: "LTS Series List (dropdown)",
    file: "hooks/useLTS.ts → useLTSSeries()",
    desc: "Populates the LTS series selector dropdown. Runs once on mount.",
    sql: `SELECT DISTINCT SERIES_ID\nFROM LEGACY_PvZ 2.FACT_SUMMARY.LTS_SUMMARY\nORDER BY SERIES_ID`,
  },
  {
    id: "lts-detail",
    name: "LTS Series Detail (5 queries)",
    file: "hooks/useLTS.ts → useLTS(seriesId)",
    desc: "Per-event stats, participation, revenue attribution and all-runs data for the selected series. Runs on series selection.",
    sql: `-- Q1: Summary (STARTED, COMPLETED, REVENUE, ARPU, ARPC)\n-- Q2: Per-event stats (EVENT_ID, N_DEVICE, N_RACE, REVENUE)\n-- Q3: Per-event participation chart\n-- Q4: Revenue attribution by run (REVENUE_ATTRIBUTION LIKE 'SERIES%')\n-- Q5: All-runs participation (SERIES_PARTICIPATION_FACT LIKE 'SERIES%')`,
  },
];

function QueriesSection() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copied, setCopied]         = useState<string | null>(null);
  const [adHocSql, setAdHocSql]     = useState("");
  const [running, setRunning]       = useState(false);
  const [runResult, setRunResult]   = useState<Record<string, unknown>[] | null>(null);
  const [runError, setRunError]     = useState<string | null>(null);
  const [rowLimit, setRowLimit]     = useState(50);

  const copySQL = (id: string, sql: string) => {
    navigator.clipboard.writeText(sql).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 1800);
    });
  };

  const runQuery = async () => {
    if (!adHocSql.trim()) return;
    setRunning(true); setRunError(null); setRunResult(null);
    try {
      const res = await fetch("/api/snowflake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql: adHocSql }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setRunResult(data.rows ?? []);
    } catch (e) {
      setRunError(String(e));
    } finally {
      setRunning(false);
    }
  };

  const displayedRows = runResult ? runResult.slice(0, rowLimit) : null;
  const resultCols    = displayedRows?.[0] ? Object.keys(displayedRows[0]) : [];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 18 }}>
        <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1)", marginBottom: 4 }}>Snowflake Queries</p>
        <p style={{ fontSize: "12px", color: "var(--text-3)", lineHeight: 1.5 }}>
          Reference for all SQL queries used in the dashboard. To change a query, edit the file listed.
          Use the <strong style={{ color: "var(--text-2)" }}>Ad-hoc Runner</strong> below to test SQL against Snowflake without touching code.
        </p>
      </div>

      {/* Query registry */}
      <div style={{ marginBottom: 20 }}>
        <p style={{ ...S.label, marginBottom: 8 }}>Registered Queries</p>
        {QUERY_DOCS.map(q => {
          const open = expandedId === q.id;
          return (
            <div key={q.id} style={{ ...S.card, marginBottom: 6, padding: "10px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                onClick={() => setExpandedId(open ? null : q.id)}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 2 }}>{q.name}</p>
                  <p style={{ fontSize: "11px", color: "var(--text-3)" }}>{q.desc}</p>
                </div>
                <span style={{ fontSize: "10px", color: "var(--accent)", background: "rgba(91,92,246,0.1)", padding: "2px 7px", borderRadius: 4, whiteSpace: "nowrap" }}>
                  {q.file}
                </span>
                <button style={{ ...S.btnGhost, padding: "3px 8px", fontSize: "10px", display: "flex", alignItems: "center", gap: 4 }}
                  onClick={e => { e.stopPropagation(); copySQL(q.id, q.sql); }}>
                  {copied === q.id ? <><Check style={{ width: 9, height: 9 }} />Copied</> : <><Copy style={{ width: 9, height: 9 }} />Copy SQL</>}
                </button>
                {open ? <ChevronUp style={{ width: 13, height: 13, color: "var(--text-3)" }} /> : <ChevronDown style={{ width: 13, height: 13, color: "var(--text-3)" }} />}
              </div>
              {open && (
                <pre style={{
                  marginTop: 10, padding: "10px 12px", borderRadius: 6,
                  background: "var(--surface-3)", border: "1px solid var(--border)",
                  fontSize: "10px", color: "var(--text-2)", overflowX: "auto",
                  lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word",
                }}>{q.sql}</pre>
              )}
            </div>
          );
        })}
      </div>

      {/* Ad-hoc query runner */}
      <div style={{ ...S.card }}>
        <p style={{ ...S.label, marginBottom: 8 }}>Ad-hoc Query Runner</p>
        <p style={{ fontSize: "11px", color: "var(--text-3)", marginBottom: 10, lineHeight: 1.5 }}>
          Run any SQL against Snowflake directly — results appear below. Use this to explore data, test query changes, or validate metric logic before editing source files.
        </p>
        <textarea
          value={adHocSql}
          onChange={e => setAdHocSql(e.target.value)}
          placeholder="SELECT * FROM LEGACY_PvZ 2.FACT_SUMMARY.DAILY_KPI LIMIT 10"
          spellCheck={false}
          style={{
            ...S.input, height: 130, fontFamily: "monospace", fontSize: "11px",
            resize: "vertical", lineHeight: 1.55,
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
          <button
            onClick={runQuery}
            disabled={running || !adHocSql.trim()}
            style={{ ...S.btnPrimary, display: "flex", alignItems: "center", gap: 5, opacity: (running || !adHocSql.trim()) ? 0.6 : 1 }}
          >
            {running ? <><RefreshCw style={{ width: 10, height: 10, animation: "spin 1s linear infinite" }} />Running…</>
              : <><Database style={{ width: 10, height: 10 }} />Run Query</>}
          </button>
          <button style={{ ...S.btnGhost, fontSize: "11px", display: "flex", alignItems: "center", gap: 4 }}
            onClick={() => { setAdHocSql(""); setRunResult(null); setRunError(null); }}>
            <X style={{ width: 10, height: 10 }} />Clear
          </button>
          {runResult && (
            <span style={{ fontSize: "11px", color: "var(--text-3)", marginLeft: "auto" }}>
              {runResult.length} row{runResult.length !== 1 ? "s" : ""} returned
              {runResult.length > rowLimit && (
                <button style={{ ...S.btnGhost, fontSize: "10px", marginLeft: 8, padding: "2px 6px" }}
                  onClick={() => setRowLimit(r => r + 50)}>
                  Show more
                </button>
              )}
            </span>
          )}
        </div>

        {runError && (
          <div style={{ marginTop: 10, padding: "8px 12px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.25)", borderRadius: 6 }}>
            <p style={{ fontSize: "11px", color: "#F87171" }}>⚠ {runError}</p>
          </div>
        )}

        {displayedRows && displayedRows.length > 0 && (
          <div style={{ marginTop: 12, overflowX: "auto", borderRadius: 6, border: "1px solid var(--border)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead>
                <tr style={{ background: "var(--surface-3)" }}>
                  {resultCols.map(c => (
                    <th key={c} style={{ padding: "6px 10px", textAlign: "left", color: "var(--text-3)", fontWeight: 600, fontSize: "10px", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayedRows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 1 ? "var(--surface-2)" : "transparent" }}>
                    {resultCols.map(c => (
                      <td key={c} style={{ padding: "5px 10px", color: "var(--text-2)", whiteSpace: "nowrap", maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {row[c] == null ? <span style={{ color: "var(--text-3)", fontStyle: "italic" }}>null</span> : String(row[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {displayedRows && displayedRows.length === 0 && (
          <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 10, textAlign: "center" }}>Query returned 0 rows.</p>
        )}
      </div>
    </div>
  );
}

// ── NAV ───────────────────────────────────────────────────────────────────────
const NAV: { id: Section; label: string; Icon: React.ElementType }[] = [
  { id: "home",        label: "Home Controls",    Icon: LayoutDashboard  },
  { id: "tabs",        label: "Modules / Tabs",   Icon: ToggleLeft       },
  { id: "sources",     label: "Coverage Sources", Icon: Rss              },
  { id: "youtube",     label: "YouTube Feed",      Icon: Youtube          },
  { id: "forecasts",   label: "Forecast Files",   Icon: FileSpreadsheet  },
  { id: "planactual",  label: "Plan vs Actual",   Icon: TrendingUp       },
  { id: "exports",     label: "Export Center",    Icon: Download         },
  { id: "competitors", label: "Competitors",      Icon: Target     },
  { id: "game",        label: "Game & App IDs",   Icon: Gamepad2   },
  { id: "ui",          label: "UI Preferences",   Icon: Paintbrush },
  { id: "copilot",     label: "PM Copilot",       Icon: Sparkles         },
  { id: "wbr",         label: "Business Review",  Icon: ClipboardList    },
  { id: "queries",     label: "Snowflake Queries", Icon: Database        },
  { id: "debug",       label: "Debug Tools",      Icon: Bug              },
];

// ── Save bar ──────────────────────────────────────────────────────────────────

function SaveBar({ isDirty, isSyncing, onSave, onPushToServer, pushStatus, onResetSection, onResetAll, onClose }: {
  isDirty: boolean; isSyncing: boolean;
  onSave: () => void;
  onPushToServer: () => void; pushStatus: "idle"|"pushing"|"ok"|"error";
  onResetSection: () => void; onResetAll: () => void; onClose: () => void;
}){
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, padding: "8px 20px",
      borderBottom: "1px solid var(--border)", background: "var(--surface-1)", flexShrink: 0, minHeight: 46,
    }}>
      {isDirty && (
        <span style={{ fontSize: "11px", color: "#f59e0b", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
          <AlertTriangle style={{ width: 11, height: 11 }} />Unsaved changes
        </span>
      )}
      {isSyncing && !isDirty && (
        <span style={{ fontSize: "11px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
          <RefreshCw style={{ width: 10, height: 10, animation: "spin 1s linear infinite" }} />Syncing…
        </span>
      )}
      <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
        {/* Push to server: force-syncs localStorage → settings.json so all devices see latest */}
        <button
          onClick={onPushToServer}
          disabled={pushStatus === "pushing"}
          title="Push your current settings to the server so all devices (localhost + network) share them"
          style={{
            ...S.btnGhost, fontSize: "11px", display: "flex", alignItems: "center", gap: 4,
            borderColor: pushStatus === "ok" ? "#34d399" : pushStatus === "error" ? "#f87171" : undefined,
            color: pushStatus === "ok" ? "#34d399" : pushStatus === "error" ? "#f87171" : undefined,
          }}
        >
          {pushStatus === "pushing"
            ? <><RefreshCw style={{ width: 10, height: 10, animation: "spin 1s linear infinite" }} />Pushing…</>
            : pushStatus === "ok"
            ? <><Check style={{ width: 10, height: 10 }} />Pushed!</>
            : <><RefreshCw style={{ width: 10, height: 10 }} />Push to Server</>
          }
        </button>
        <button style={{ ...S.btnGhost, fontSize: "11px", display: "flex", alignItems: "center", gap: 4 }} onClick={onResetSection}>
          <RotateCcw style={{ width: 10, height: 10 }} />Reset Section
        </button>
        <button style={{ ...S.btnDanger, fontSize: "11px", display: "flex", alignItems: "center", gap: 4 }} onClick={() => { if (confirm("Reset ALL settings to defaults?")) onResetAll(); }}>
          <X style={{ width: 10, height: 10 }} />Reset All
        </button>
        <button style={{ ...S.btnPrimary, display: "flex", alignItems: "center", gap: 4, opacity: isSyncing ? 0.7 : 1 }} onClick={onSave} disabled={isSyncing}>
          {isSyncing ? <RefreshCw style={{ width: 10, height: 10, animation: "spin 1s linear infinite" }} /> : <Save style={{ width: 10, height: 10 }} />}
          {isSyncing ? "Saving…" : "Save Changes"}
        </button>
        <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 2px" }} />
        <button
          onClick={onClose}
          title="Close Control Center"
          style={{
            width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)",
            background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            color: "var(--text-3)",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)"; (e.currentTarget as HTMLElement).style.color = "var(--text-1)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; }}
        >
          <X style={{ width: 14, height: 14 }} />
        </button>
      </div>
    </div>
  );
}

// ── Root component ────────────────────────────────────────────────────────────

const SECTION_KEY_MAP: Partial<Record<Section, keyof typeof DEFAULT_SETTINGS>> = {
  home:        "homeWidgets",
  tabs:        "enabledTabs",
  sources:     "coverageSources",
  youtube:     "youtubeSettings",
  planactual:  "planActual",
  exports:     "exportPresets",
  competitors: "competitors",
  game:        "gameSettings",
  ui:          "uiPreferences",
  copilot:     "copilot",
  wbr:         "wbrFieldMap",
  debug:       "debug",
};

export function ControlCenter() {
  const { settings, isDirty, isSyncing, save, reset, update } = useAppSettings();
  const [active, setActive] = useState<Section>("home");
  const [toast,  setToast]  = useState("");
  const [pushStatus, setPushStatus] = useState<"idle"|"pushing"|"ok"|"error">("idle");
  const router = useRouter();

  const handleSave = () => { save(); setToast("Settings saved & synced to server ✓"); };
  const handleResetSection = () => {
    const key = SECTION_KEY_MAP[active];
    if (key) { reset(key); } else { reset(); }
  };

  // Force-push current settings to server (useful when localStorage has data but server doesn't)
  const handlePushToServer = async () => {
    setPushStatus("pushing");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      }).then(r => r.json());
      setPushStatus(res.ok ? "ok" : "error");
      if (res.ok) setToast("Settings pushed to server ✓ — all devices will now sync");
      else setToast("Push failed: " + (res.error ?? "unknown error"));
    } catch (e) {
      setPushStatus("error");
      setToast("Push failed: " + String(e));
    }
    setTimeout(() => setPushStatus("idle"), 3000);
  };

  const renderSection = () => {
    switch (active) {
      case "home":       return <HomeSection        widgets={settings.homeWidgets}       onChange={v => update("homeWidgets", v)} />;
      case "tabs":       return <TabsSection         tabs={settings.enabledTabs}          onChange={v => update("enabledTabs", v)} />;
      case "sources":    return <SourcesSection      sources={settings.coverageSources}   onChange={v => update("coverageSources", v)} />;
      case "youtube":    return <YouTubeSection      yt={settings.youtubeSettings}        onChange={v => update("youtubeSettings", v)} />;
      case "forecasts":  return <ForecastsSection />;
      case "planactual": return <PlanActualSection   pa={settings.planActual}             onChange={v => update("planActual", v)} />;
      case "exports":    return <ExportsSection />;
      case "competitors":return <CompetitorsSection  competitors={settings.competitors}   onChange={v => update("competitors", v)} />;
      case "game":       return <GameSection          cfg={settings.gameSettings}          onChange={v => update("gameSettings", v)} />;
      case "ui":         return <UISection            ui={settings.uiPreferences}          onChange={v => update("uiPreferences", v)} />;
      case "copilot":    return <CopilotSection      cfg={settings.copilot}               onChange={v => update("copilot", v)} />;
      case "wbr":        return <WBRSection           fieldMap={settings.wbrFieldMap}       onFieldMap={v => update("wbrFieldMap", v)} sheets={settings.googleSheets} onSheets={v => update("googleSheets", v)} />;
      case "queries":    return <QueriesSection />;
      case "debug":      return <DebugSection         dbg={settings.debug}                  onChange={v => update("debug", v)} />;
    }
  };

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden", background: "var(--bg)" }}>
      {toast && <Toast msg={toast} onClose={() => setToast("")} />}

      {/* ── Left sidebar ── */}
      <aside style={{
        width: 210, flexShrink: 0, borderRight: "1px solid var(--border)",
        background: "var(--surface-1)", display: "flex", flexDirection: "column", overflowY: "auto",
      }}>
        <div style={{ padding: "14px 14px 10px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", margin: 0 }}>Control Center</p>
            <button
              onClick={() => router.back()}
              title="Close — go back"
              style={{
                display: "flex", alignItems: "center", gap: 4,
                background: "var(--surface-3)", border: "1px solid var(--border)",
                borderRadius: 5, padding: "3px 8px", cursor: "pointer",
                fontSize: "11px", color: "var(--text-2)",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-1)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
            >
              <ArrowLeft style={{ width: 11, height: 11 }} />Back
            </button>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-2)", marginTop: 2 }}>Settings & Debug</p>
        </div>
        <nav style={{ padding: "6px 8px", flex: 1 }}>
          {NAV.map(({ id, label, Icon }) => {
            const a = active === id;
            return (
              <button key={id} onClick={() => setActive(id)} style={{
                display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", width: "100%",
                borderRadius: 6, border: "none", cursor: "pointer", textAlign: "left", marginBottom: 1,
                background: a ? "rgba(255,255,255,0.07)" : "transparent",
                color: a ? "var(--text-1)" : "var(--text-2)",
                fontSize: "13px", fontWeight: a ? 600 : 400,
              }}>
                <Icon style={{ width: 14, height: 14, color: a ? "var(--accent)" : "var(--text-3)", flexShrink: 0 }} />
                {label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ── Right panel ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <SaveBar isDirty={isDirty} isSyncing={isSyncing} onSave={handleSave} onPushToServer={handlePushToServer} pushStatus={pushStatus} onResetSection={handleResetSection} onResetAll={() => reset()} onClose={() => router.back()} />
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {renderSection()}
        </div>
      </div>
    </div>
  );
}
