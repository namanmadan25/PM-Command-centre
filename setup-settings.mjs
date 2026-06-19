/**
 * Run once: node setup-settings.mjs
 * Creates components/modules/settings/ControlCenter.tsx
 */
import { mkdirSync, writeFileSync } from 'fs';

const DIR = 'c:/Projects/PM CC/components/modules/settings';
mkdirSync(DIR, { recursive: true });
console.log('âœ“ Created directory:', DIR);

const CONTENT = `"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  CSSProperties,
} from "react";
import {
  LayoutDashboard,
  ToggleLeft,
  Rss,
  Youtube,
  FileSpreadsheet,
  TrendingUp,
  Download,
  Target,
  Paintbrush,
  Bug,
  HelpCircle,
  ChevronUp,
  ChevronDown,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Clipboard,
  Save,
  RotateCcw,
} from "lucide-react";
import { useAppSettings } from "@/hooks/useAppSettings";
import {
  genId,
  DEFAULT_SETTINGS,
  type CoverageSource,
  type Competitor,
  type SourceType,
  type SourceCategory,
  type CompetitorCategory,
  type ExportFormat,
  type PlanMetric,
  type TimeGrain,
  type VarianceView,
} from "@/lib/appSettings";

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Shared styles
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const S = {
  card: {
    background: "var(--surface-1)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "16px",
  } as CSSProperties,

  label: {
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.07em",
    textTransform: "uppercase" as const,
    color: "var(--text-3)",
    marginBottom: 6,
    display: "block",
  } as CSSProperties,

  input: {
    background: "var(--surface-2)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "6px 10px",
    fontSize: 13,
    color: "var(--text-1)",
    width: "100%",
    outline: "none",
    boxSizing: "border-box" as const,
  } as CSSProperties,

  select: {
    background: "var(--surface-2)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "6px 10px",
    fontSize: 13,
    color: "var(--text-1)",
    outline: "none",
    cursor: "pointer",
  } as CSSProperties,

  btnPrimary: {
    background: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "7px 14px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 6,
  } as CSSProperties,

  btnGhost: {
    background: "transparent",
    color: "var(--text-2)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "6px 12px",
    fontSize: 12,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 5,
  } as CSSProperties,

  btnDanger: {
    background: "rgba(239,68,68,0.12)",
    color: "var(--red-text)",
    border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: 6,
    padding: "6px 12px",
    fontSize: 12,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 5,
  } as CSSProperties,

  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 12px",
    borderRadius: 6,
    background: "var(--surface-2)",
    marginBottom: 4,
  } as CSSProperties,

  badge: (color: string): CSSProperties => ({
    fontSize: 10,
    fontWeight: 600,
    padding: "2px 7px",
    borderRadius: 20,
    background: color + "22",
    color: color,
    letterSpacing: "0.04em",
    textTransform: "uppercase" as const,
  }),

  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: "var(--text-1)",
    marginBottom: 4,
  } as CSSProperties,

  sectionDesc: {
    fontSize: 13,
    color: "var(--text-3)",
    marginBottom: 20,
    lineHeight: 1.5,
  } as CSSProperties,

  divider: {
    height: 1,
    background: "var(--border)",
    margin: "20px 0",
  } as CSSProperties,
};

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Tip â€“ small inline tooltip
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Tip({ text }: { text: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <HelpCircle
        size={14}
        style={{ color: "var(--text-3)", cursor: "help", flexShrink: 0 }}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
      />
      {visible && (
        <span
          style={{
            position: "absolute",
            bottom: "calc(100% + 6px)",
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--surface-3, #1e1e2e)",
            border: "1px solid var(--border-strong)",
            borderRadius: 6,
            padding: "8px 12px",
            fontSize: 12,
            color: "var(--text-2)",
            whiteSpace: "normal",
            width: 260,
            lineHeight: 1.5,
            zIndex: 999,
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
          }}
        >
          {text}
        </span>
      )}
    </span>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// ToggleSwitch
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ToggleSwitch({
  on,
  onChange,
  label,
  small,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  small?: boolean;
}) {
  const w = small ? 32 : 40;
  const h = small ? 18 : 22;
  const d = small ? 14 : 18;
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <span
        onClick={() => onChange(!on)}
        style={{
          width: w,
          height: h,
          borderRadius: h,
          background: on ? "var(--accent)" : "var(--border-strong, #444)",
          position: "relative",
          display: "inline-block",
          flexShrink: 0,
          transition: "background 0.2s",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: (h - d) / 2,
            left: on ? w - d - (h - d) / 2 : (h - d) / 2,
            width: d,
            height: d,
            borderRadius: "50%",
            background: "#fff",
            transition: "left 0.2s",
          }}
        />
      </span>
      {label && (
        <span style={{ fontSize: 13, color: "var(--text-2)" }}>{label}</span>
      )}
    </label>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Toast helper
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2800);
  }, []);
  return { msg, show };
}

function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        background: "var(--surface-3, #1e1e2e)",
        border: "1px solid var(--border-strong)",
        borderRadius: 8,
        padding: "10px 16px",
        fontSize: 13,
        color: "var(--green-text)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 8,
        boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
      }}
    >
      <CheckCircle2 size={15} />
      {msg}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section nav config
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type SectionId =
  | "home"
  | "tabs"
  | "coverage"
  | "youtube"
  | "forecast"
  | "planActual"
  | "export"
  | "competitors"
  | "ui"
  | "debug";

const SECTIONS: {
  id: SectionId;
  label: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>;
  desc: string;
  tip: string;
}[] = [
  {
    id: "home",
    label: "Home Controls",
    icon: LayoutDashboard,
    desc: "Control which widgets appear on the home dashboard.",
    tip: "Controls which widgets appear on the PM Command Center home page.",
  },
  {
    id: "tabs",
    label: "Modules / Tabs",
    icon: ToggleLeft,
    desc: "Enable or disable navigation tabs.",
    tip: "Use this to temporarily hide modules that are not ready or not useful.",
  },
  {
    id: "coverage",
    label: "Coverage Sources",
    icon: Rss,
    desc: "Manage RSS, API, and web coverage sources.",
    tip: "Paste RSS feed URL, API endpoint, or source homepage depending on type.",
  },
  {
    id: "youtube",
    label: "YouTube Feed",
    icon: Youtube,
    desc: "Tune YouTube recommendation quality.",
    tip: "Use this to tune video recommendation quality without editing code.",
  },
  {
    id: "forecast",
    label: "Forecast Files",
    icon: FileSpreadsheet,
    desc: "View and manage uploaded forecast vintages.",
    tip: "Upload forecast files on the Forecast page. Manage them here.",
  },
  {
    id: "planActual",
    label: "Plan vs Actual",
    icon: TrendingUp,
    desc: "Configure plan vs actual comparison settings.",
    tip: "Choose which forecast versions should be compared against actual performance.",
  },
  {
    id: "export",
    label: "Export Center",
    icon: Download,
    desc: "Export data for Slack, email, or weekly reviews.",
    tip: "Export data or summaries for Slack, email, docs, or weekly reviews.",
  },
  {
    id: "competitors",
    label: "Competitors",
    icon: Target,
    desc: "Manage competitor and benchmark games.",
    tip: "Add competitors or benchmark games to monitor market signals.",
  },
  {
    id: "ui",
    label: "UI Preferences",
    icon: Paintbrush,
    desc: "Personalize look and feel.",
    tip: "Personalize how the command center looks and behaves.",
  },
  {
    id: "debug",
    label: "Debug Tools",
    icon: Bug,
    desc: "Feature flags, cache tools, and diagnostics.",
    tip: "Use this to diagnose why a module is not showing expected data.",
  },
];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Color helpers
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function priorityColor(p: string) {
  return p === "high" ? "#f59e0b" : p === "low" ? "var(--text-3)" : "var(--accent)";
}

function typeColor(t: string) {
  const m: Record<string, string> = {
    RSS: "#34d399", API: "#60a5fa", Manual: "#a78bfa", Web: "#fb923c",
  };
  return m[t] ?? "var(--text-2)";
}

function categoryColor(c: string) {
  const m: Record<string, string> = {
    Direct: "#f87171", Adjacent: "#fb923c", Benchmark: "#60a5fa", Other: "var(--text-3)",
    Gaming: "#34d399", Mobile: "#a78bfa", Industry: "#f59e0b", Competitor: "#f87171",
    Finance: "#60a5fa", Social: "#e879f9",
  };
  return m[c] ?? "var(--text-2)";
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 1: Home Controls
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function HomeControlsSection() {
  const { settings, update } = useAppSettings();
  const widgets = useMemo(
    () => [...settings.homeWidgets].sort((a, b) => a.order - b.order),
    [settings.homeWidgets]
  );

  function move(idx: number, dir: -1 | 1) {
    const arr = [...widgets];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx].order, arr[target].order] = [arr[target].order, arr[idx].order];
    update("homeWidgets", arr);
  }

  function toggle(id: string, val: boolean) {
    update(
      "homeWidgets",
      settings.homeWidgets.map((w) => (w.id === id ? { ...w, enabled: val } : w))
    );
  }

  return (
    <div>
      {widgets.map((w, i) => (
        <div key={w.id} style={S.row}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0}
                style={{
                  background: "none", border: "none",
                  cursor: i === 0 ? "not-allowed" : "pointer",
                  padding: 1,
                  color: i === 0 ? "var(--text-3)" : "var(--text-2)",
                  lineHeight: 1,
                }}
              >
                <ChevronUp size={13} />
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === widgets.length - 1}
                style={{
                  background: "none", border: "none",
                  cursor: i === widgets.length - 1 ? "not-allowed" : "pointer",
                  padding: 1,
                  color: i === widgets.length - 1 ? "var(--text-3)" : "var(--text-2)",
                  lineHeight: 1,
                }}
              >
                <ChevronDown size={13} />
              </button>
            </div>
            <span style={{ fontSize: 13, color: "var(--text-1)", fontWeight: 500 }}>
              {w.label}
            </span>
          </div>
          <ToggleSwitch on={w.enabled} onChange={(v) => toggle(w.id, v)} />
        </div>
      ))}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 2: Modules / Tabs
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function TabsSection() {
  const { settings, update } = useAppSettings();

  function toggle(id: string, val: boolean) {
    update(
      "enabledTabs",
      settings.enabledTabs.map((t) => (t.id === id ? { ...t, enabled: val } : t))
    );
  }

  return (
    <div>
      {settings.enabledTabs.map((tab) => (
        <div key={tab.id} style={S.row}>
          <div>
            <div style={{ fontSize: 13, color: "var(--text-1)", fontWeight: 500 }}>
              {tab.label}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
              {tab.href}
            </div>
          </div>
          <ToggleSwitch on={tab.enabled} onChange={(v) => toggle(tab.id, v)} />
        </div>
      ))}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 3: Coverage Sources
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const BLANK_SOURCE: Omit<CoverageSource, "id"> = {
  name: "", type: "RSS", url: "", category: "Gaming",
  enabled: true, priority: "normal", refreshHz: "daily", notes: "",
};

function CoverageSourcesSection() {
  const { settings, update } = useAppSettings();
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<CoverageSource, "id">>(BLANK_SOURCE);

  function saveNew() {
    if (!form.name.trim()) return;
    update("coverageSources", [...settings.coverageSources, { ...form, id: genId() }]);
    setAdding(false);
    setForm(BLANK_SOURCE);
  }

  function saveEdit() {
    if (!editId || !form.name.trim()) return;
    update("coverageSources", settings.coverageSources.map((s) => s.id === editId ? { ...s, ...form } : s));
    setEditId(null);
  }

  function del(id: string) {
    update("coverageSources", settings.coverageSources.filter((s) => s.id !== id));
  }

  function startEdit(s: CoverageSource) {
    setEditId(s.id);
    setForm({ name: s.name, type: s.type, url: s.url, category: s.category, enabled: s.enabled, priority: s.priority, refreshHz: s.refreshHz, notes: s.notes });
  }

  function toggleSource(id: string, val: boolean) {
    update("coverageSources", settings.coverageSources.map((s) => s.id === id ? { ...s, enabled: val } : s));
  }

  const FieldWrap = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div style={{ marginBottom: 10 }}>
      <span style={S.label}>{label}</span>
      {children}
    </div>
  );

  const renderForm = (onSave: () => void, onCancel: () => void) => (
    <div style={{ ...S.card, background: "var(--surface-2)", marginBottom: 8, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <FieldWrap label="Name">
        <input style={S.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Pocket Gamer" />
      </FieldWrap>
      <FieldWrap label="Type">
        <select style={{ ...S.select, width: "100%" }} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as SourceType }))}>
          {(["RSS", "API", "Manual", "Web"] as SourceType[]).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FieldWrap>
      <div style={{ gridColumn: "1 / -1" }}>
        <FieldWrap label="URL">
          <input style={S.input} value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://..." />
        </FieldWrap>
      </div>
      <FieldWrap label="Category">
        <select style={{ ...S.select, width: "100%" }} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as SourceCategory }))}>
          {(["Gaming","Mobile","Industry","Competitor","Finance","Social","Other"] as SourceCategory[]).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </FieldWrap>
      <FieldWrap label="Priority">
        <select style={{ ...S.select, width: "100%" }} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as "high"|"normal"|"low" }))}>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </FieldWrap>
      <FieldWrap label="Refresh">
        <select style={{ ...S.select, width: "100%" }} value={form.refreshHz} onChange={(e) => setForm((f) => ({ ...f, refreshHz: e.target.value as CoverageSource["refreshHz"] }))}>
          <option value="realtime">Realtime</option>
          <option value="hourly">Hourly</option>
          <option value="daily">Daily</option>
          <option value="manual">Manual</option>
        </select>
      </FieldWrap>
      <div style={{ gridColumn: "1 / -1" }}>
        <FieldWrap label="Notes">
          <input style={S.input} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." />
        </FieldWrap>
      </div>
      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8 }}>
        <button style={S.btnPrimary} onClick={onSave}><Check size={14} /> Save</button>
        <button style={S.btnGhost} onClick={onCancel}><X size={14} /> Cancel</button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <button style={S.btnPrimary} onClick={() => { setAdding(true); setEditId(null); setForm(BLANK_SOURCE); }}>
          <Plus size={14} /> Add Source
        </button>
      </div>
      {adding && renderForm(saveNew, () => setAdding(false))}
      {settings.coverageSources.map((src) => (
        <div key={src.id}>
          {editId === src.id ? renderForm(saveEdit, () => setEditId(null)) : (
            <div style={{ ...S.row, flexWrap: "wrap" as const, gap: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" as const }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)" }}>{src.name}</span>
                  <span style={S.badge(typeColor(src.type))}>{src.type}</span>
                  <span style={S.badge(categoryColor(src.category))}>{src.category}</span>
                  <span style={S.badge(priorityColor(src.priority))}>{src.priority}</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const, maxWidth: 400 }}>
                  {src.url}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ToggleSwitch on={src.enabled} onChange={(v) => toggleSource(src.id, v)} small />
                <button style={{ ...S.btnGhost, padding: "5px 8px" }} onClick={() => startEdit(src)} title="Edit"><Edit2 size={13} /></button>
                <button style={{ ...S.btnDanger, padding: "5px 8px" }} onClick={() => del(src.id)} title="Delete"><Trash2 size={13} /></button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 4: YouTube Feed Controls
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function YouTubeFeedSection() {
  const { settings, update } = useAppSettings();
  const yt = settings.youtubeSettings;

  function set<K extends keyof typeof yt>(k: K, v: (typeof yt)[K]) {
    update("youtubeSettings", { ...yt, [k]: v });
  }

  const [newTrusted, setNewTrusted] = useState("");
  const [newBlocked, setNewBlocked] = useState("");
  const [newKw, setNewKw] = useState("");

  function addToList(key: "trustedChannels" | "blockedChannels" | "blockedKeywords", val: string, clear: () => void) {
    if (!val.trim()) return;
    set(key, [...(yt[key] as string[]), val.trim()]);
    clear();
  }

  function removeFromList(key: "trustedChannels" | "blockedChannels" | "blockedKeywords", i: number) {
    const arr = [...(yt[key] as string[])];
    arr.splice(i, 1);
    set(key, arr);
  }

  const SliderRow = ({ label, field, min, max, step }: { label: string; field: keyof typeof yt; min: number; max: number; step: number }) => {
    const val = yt[field] as number;
    return (
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 12, color: "var(--text-2)" }}>{label}</span>
          <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>{step < 1 ? val.toFixed(2) : val}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={val}
          onChange={(e) => set(field, parseFloat(e.target.value) as (typeof yt)[typeof field])}
          style={{ width: "100%", accentColor: "var(--accent)" }}
        />
      </div>
    );
  };

  const ListEditor = ({ title, items, onRemove, inputVal, setInput, onAdd, placeholder }: {
    title: string; items: string[]; onRemove: (i: number) => void;
    inputVal: string; setInput: (v: string) => void; onAdd: () => void; placeholder: string;
  }) => (
    <div style={{ ...S.card, marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 10 }}>{title}</div>
      {items.length === 0 && <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 8 }}>None added.</div>}
      <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 6, marginBottom: 10 }}>
        {items.map((it, i) => (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: 4, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 20, padding: "3px 10px", fontSize: 12, color: "var(--text-1)" }}>
            {it}
            <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 0, lineHeight: 1 }} onClick={() => onRemove(i)}>
              <X size={11} />
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input style={{ ...S.input, flex: 1 }} value={inputVal} onChange={(e) => setInput(e.target.value)} placeholder={placeholder} onKeyDown={(e) => e.key === "Enter" && onAdd()} />
        <button style={S.btnPrimary} onClick={onAdd}><Plus size={13} /></button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ ...S.card, marginBottom: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {([
            ["enabled", "Enable YouTube Feed"],
            ["trustedOnly", "Trusted Channels Only"],
            ["showCurated", "Show Curated"],
            ["showDiscovered", "Show Discovered"],
            ["hideLowConfidence", "Hide Low Confidence"],
          ] as [keyof typeof yt, string][]).map(([k, label]) => (
            <div key={k as string} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0" }}>
              <span style={{ fontSize: 13, color: "var(--text-1)" }}>{label}</span>
              <ToggleSwitch on={yt[k] as boolean} onChange={(v) => set(k, v as (typeof yt)[typeof k])} small />
            </div>
          ))}
        </div>
      </div>
      <div style={S.card}>
        <SliderRow label="Main Feed Threshold" field="mainFeedThreshold" min={0} max={1} step={0.05} />
        <SliderRow label="Unknown Channel Threshold" field="unknownChannelThreshold" min={0} max={1} step={0.05} />
        <SliderRow label="Live Ops Threshold" field="liveOpsThreshold" min={0} max={1} step={0.05} />
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>Min Views (Unknown)</span>
            <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>{yt.minViewsUnknown.toLocaleString()}</span>
          </div>
          <input type="range" min={0} max={50000} step={500} value={yt.minViewsUnknown}
            onChange={(e) => set("minViewsUnknown", parseInt(e.target.value))}
            style={{ width: "100%", accentColor: "var(--accent)" }} />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>Max Videos Displayed</span>
            <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>{yt.maxVideosDisplayed}</span>
          </div>
          <input type="range" min={5} max={100} step={5} value={yt.maxVideosDisplayed}
            onChange={(e) => set("maxVideosDisplayed", parseInt(e.target.value))}
            style={{ width: "100%", accentColor: "var(--accent)" }} />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <ListEditor title="Trusted Channels" items={yt.trustedChannels} onRemove={(i) => removeFromList("trustedChannels", i)} inputVal={newTrusted} setInput={setNewTrusted} onAdd={() => addToList("trustedChannels", newTrusted, () => setNewTrusted(""))} placeholder="Channel ID (UCxxx...)" />
        <ListEditor title="Blocked Channels" items={yt.blockedChannels} onRemove={(i) => removeFromList("blockedChannels", i)} inputVal={newBlocked} setInput={setNewBlocked} onAdd={() => addToList("blockedChannels", newBlocked, () => setNewBlocked(""))} placeholder="Channel ID (UCxxx...)" />
        <ListEditor title="Blocked Keywords" items={yt.blockedKeywords} onRemove={(i) => removeFromList("blockedKeywords", i)} inputVal={newKw} setInput={setNewKw} onAdd={() => addToList("blockedKeywords", newKw, () => setNewKw(""))} placeholder="e.g. giveaway, hack..." />
      </div>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 5: Forecast Files
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface ForecastVintage {
  key: string;
  label: string;
  fileName: string;
  uploadedAt: string;
  data?: unknown[];
}

type ForecastStore = Record<string, ForecastVintage>;
const VINTAGE_ORDER = ["march", "july", "october", "january"];

function ForecastFilesSection() {
  const [vintages, setVintages] = useState<(Omit<ForecastVintage, "data"> & { rowCount?: number; hasData: boolean })[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pvz2-forecast-vintages-v1");
      if (!raw) return;
      const store = JSON.parse(raw) as ForecastStore;
      const list = Object.values(store).map((v) => ({
        key: v.key, label: v.label, fileName: v.fileName, uploadedAt: v.uploadedAt,
        rowCount: Array.isArray(v.data) ? v.data.length : undefined,
        hasData: Array.isArray(v.data) && v.data.length > 0,
      }));
      list.sort((a, b) =>
        (VINTAGE_ORDER.indexOf(a.key) === -1 ? 99 : VINTAGE_ORDER.indexOf(a.key)) -
        (VINTAGE_ORDER.indexOf(b.key) === -1 ? 99 : VINTAGE_ORDER.indexOf(b.key))
      );
      setVintages(list);
    } catch { setVintages([]); }
  }, []);

  function deleteVintage(key: string) {
    try {
      const raw = localStorage.getItem("pvz2-forecast-vintages-v1");
      if (!raw) return;
      const store = JSON.parse(raw) as ForecastStore;
      delete store[key];
      localStorage.setItem("pvz2-forecast-vintages-v1", JSON.stringify(store));
      setVintages((prev) => prev.filter((v) => v.key !== key));
    } catch { /* ignore */ }
  }

  const activeKey = vintages.find((v) => VINTAGE_ORDER.includes(v.key))?.key;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, padding: "10px 14px", background: "var(--surface-2)", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13, color: "var(--text-2)" }}>
        <AlertCircle size={15} style={{ color: "var(--amber, #f59e0b)" }} />
        To upload new forecast files, visit the{" "}
        <a href="/forecast" style={{ color: "var(--accent)", textDecoration: "underline", marginLeft: 3 }}>
          Forecast page
        </a>
      </div>
      {vintages.length === 0 ? (
        <div style={{ ...S.card, textAlign: "center" as const, color: "var(--text-3)", fontSize: 13, padding: 32 }}>
          No forecast vintages uploaded yet.
        </div>
      ) : (
        vintages.map((v) => (
          <div key={v.key} style={{ ...S.row, marginBottom: 6, borderLeft: v.key === activeKey ? "3px solid var(--accent)" : "3px solid transparent" }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-1)" }}>{v.label}</span>
                {v.key === activeKey && <span style={S.badge("var(--accent)")}>Active</span>}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
                {v.fileName} {v.rowCount != null ? "Â· " + v.rowCount + " rows" : ""} Â· Uploaded {v.uploadedAt ? new Date(v.uploadedAt).toLocaleDateString() : "â€”"}
              </div>
            </div>
            <button style={{ ...S.btnDanger, padding: "5px 8px" }} onClick={() => deleteVintage(v.key)} title="Delete vintage">
              <Trash2 size={13} />
            </button>
          </div>
        ))
      )}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 6: Plan vs Actual
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const ALL_METRICS: { id: PlanMetric; label: string }[] = [
  { id: "dau", label: "DAU" },
  { id: "totalRevenue", label: "Total Revenue" },
  { id: "mtxRevenue", label: "MTX Revenue" },
  { id: "adRevenue", label: "Ad Revenue" },
  { id: "installs", label: "Installs" },
  { id: "conversion", label: "Conversion" },
  { id: "arpdau", label: "ARPDAU" },
  { id: "spenders", label: "Spenders" },
];

function PlanActualSection() {
  const { settings, update } = useAppSettings();
  const pa = settings.planActual;

  function toggleMetric(id: PlanMetric, checked: boolean) {
    update("planActual", {
      ...pa,
      selectedMetrics: checked ? [...pa.selectedMetrics, id] : pa.selectedMetrics.filter((m) => m !== id),
    });
  }

  function BtnGroup<T extends string>({ label, options, value, onChange }: {
    label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
  }) {
    return (
      <div style={{ marginBottom: 14 }}>
        <span style={S.label}>{label}</span>
        <div style={{ display: "flex", gap: 6 }}>
          {options.map((o) => (
            <button key={o.value} onClick={() => onChange(o.value)} style={{
              padding: "6px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, border: "1px solid", cursor: "pointer",
              background: value === o.value ? "var(--accent)" : "var(--surface-2)",
              color: value === o.value ? "#fff" : "var(--text-2)",
              borderColor: value === o.value ? "var(--accent)" : "var(--border)",
            }}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const [availableVintages, setAvailableVintages] = useState<string[]>(VINTAGE_ORDER);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pvz2-forecast-vintages-v1");
      if (raw) setAvailableVintages(Object.keys(JSON.parse(raw)));
    } catch { /* ignore */ }
  }, []);

  return (
    <div>
      <div style={S.card}>
        <span style={S.label}>Selected Metrics</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {ALL_METRICS.map((m) => (
            <label key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={pa.selectedMetrics.includes(m.id)} onChange={(e) => toggleMetric(m.id, e.target.checked)} style={{ accentColor: "var(--accent)", width: 14, height: 14 }} />
              <span style={{ fontSize: 13, color: "var(--text-1)" }}>{m.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div style={{ height: 14 }} />
      <div style={S.card}>
        <BtnGroup label="Time Grain" options={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }]} value={pa.timeGrain} onChange={(v) => update("planActual", { ...pa, timeGrain: v as TimeGrain })} />
        <BtnGroup label="Variance View" options={[{ value: "absolute", label: "Absolute" }, { value: "percentage", label: "Percentage" }, { value: "both", label: "Both" }]} value={pa.varianceView} onChange={(v) => update("planActual", { ...pa, varianceView: v as VarianceView })} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0" }}>
          <span style={{ fontSize: 13, color: "var(--text-1)" }}>Show Actuals</span>
          <ToggleSwitch on={pa.showActuals} onChange={(v) => update("planActual", { ...pa, showActuals: v })} />
        </div>
      </div>
      <div style={{ height: 14 }} />
      <div style={S.card}>
        <span style={S.label}>Active Vintages</span>
        <div style={{ display: "flex", flexDirection: "column" as const, gap: 8 }}>
          {availableVintages.map((key) => (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={pa.activeVintages.includes(key)}
                onChange={(e) => update("planActual", {
                  ...pa,
                  activeVintages: e.target.checked ? [...pa.activeVintages, key] : pa.activeVintages.filter((v) => v !== key),
                })}
                style={{ accentColor: "var(--accent)", width: 14, height: 14 }}
              />
              <span style={{ fontSize: 13, color: "var(--text-1)", textTransform: "capitalize" as const }}>{key}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 7: Export Center
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ExportCenterSection({ showToast }: { showToast: (m: string) => void }) {
  const { settings, update } = useAppSettings();
  const presets = settings.exportPresets;

  function togglePreset(id: string, val: boolean) {
    update("exportPresets", presets.map((p) => p.id === id ? { ...p, enabled: val } : p));
  }
  function setFormat(id: string, fmt: ExportFormat) {
    update("exportPresets", presets.map((p) => p.id === id ? { ...p, format: fmt } : p));
  }

  return (
    <div>
      <div style={{ ...S.card, marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>Quick Export</div>
        <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8 }}>
          <button style={S.btnGhost} onClick={() => showToast("Export initiated: Yesterday Metrics")}><Clipboard size={13} /> Copy Yesterday Metrics</button>
          <button style={S.btnGhost} onClick={() => showToast("Export initiated: Coverage CSV")}><Download size={13} /> Download Coverage CSV</button>
          <button style={S.btnGhost} onClick={() => showToast("Export initiated: Weekly Summary")}><Clipboard size={13} /> Copy Weekly Summary</button>
        </div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 8, letterSpacing: "0.06em", textTransform: "uppercase" as const }}>
        Export Presets
      </div>
      {presets.map((preset) => (
        <div key={preset.id} style={{ ...S.card, marginBottom: 8, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" as const }}>
          <ToggleSwitch on={preset.enabled} onChange={(v) => togglePreset(preset.id, v)} small />
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)" }}>{preset.label}</div>
            <div style={{ fontSize: 11, color: "var(--text-3)", textTransform: "capitalize" as const }}>{preset.scope}</div>
          </div>
          <select style={{ ...S.select, fontSize: 12 }} value={preset.format} onChange={(e) => setFormat(preset.id, e.target.value as ExportFormat)}>
            {(["csv", "excel", "markdown", "clipboard"] as ExportFormat[]).map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <button style={{ ...S.btnPrimary, fontSize: 12, padding: "6px 12px" }} onClick={() => showToast("Export initiated: " + preset.label)}>
            <Download size={13} /> Export
          </button>
        </div>
      ))}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 8: Competitors
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const BLANK_COMPETITOR: Omit<Competitor, "id"> = {
  name: "", category: "Direct", storeUrl: "", enabled: true, notes: "",
};

function CompetitorsSection() {
  const { settings, update } = useAppSettings();
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Competitor, "id">>(BLANK_COMPETITOR);

  function saveNew() {
    if (!form.name.trim()) return;
    update("competitors", [...settings.competitors, { ...form, id: genId() }]);
    setAdding(false);
    setForm(BLANK_COMPETITOR);
  }
  function saveEdit() {
    if (!editId) return;
    update("competitors", settings.competitors.map((c) => c.id === editId ? { ...c, ...form } : c));
    setEditId(null);
  }
  function del(id: string) { update("competitors", settings.competitors.filter((c) => c.id !== id)); }
  function startEdit(c: Competitor) {
    setEditId(c.id);
    setForm({ name: c.name, category: c.category, storeUrl: c.storeUrl, enabled: c.enabled, notes: c.notes });
  }
  function toggleCompetitor(id: string, val: boolean) {
    update("competitors", settings.competitors.map((c) => c.id === id ? { ...c, enabled: val } : c));
  }

  const CompForm = ({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) => (
    <div style={{ ...S.card, background: "var(--surface-2)", marginBottom: 8 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
        <div>
          <span style={S.label}>Name</span>
          <input style={S.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Game name" />
        </div>
        <div>
          <span style={S.label}>Category</span>
          <select style={{ ...S.select, width: "100%" }} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as CompetitorCategory }))}>
            {(["Direct", "Adjacent", "Benchmark", "Other"] as CompetitorCategory[]).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <span style={S.label}>Store URL</span>
          <input style={S.input} value={form.storeUrl} onChange={(e) => setForm((f) => ({ ...f, storeUrl: e.target.value }))} placeholder="https://play.google.com/store/apps/..." />
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <span style={S.label}>Notes</span>
          <input style={S.input} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional..." />
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button style={S.btnPrimary} onClick={onSave}><Check size={14} /> Save</button>
        <button style={S.btnGhost} onClick={onCancel}><X size={14} /> Cancel</button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <button style={S.btnPrimary} onClick={() => { setAdding(true); setEditId(null); setForm(BLANK_COMPETITOR); }}>
          <Plus size={14} /> Add Competitor
        </button>
      </div>
      {adding && <CompForm onSave={saveNew} onCancel={() => setAdding(false)} />}
      {settings.competitors.map((comp) => (
        <div key={comp.id}>
          {editId === comp.id ? <CompForm onSave={saveEdit} onCancel={() => setEditId(null)} /> : (
            <div style={{ ...S.row, gap: 8, flexWrap: "wrap" as const }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" as const }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)" }}>{comp.name}</span>
                  <span style={S.badge(categoryColor(comp.category))}>{comp.category}</span>
                </div>
                {comp.storeUrl && (
                  <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const, maxWidth: 360 }}>
                    {comp.storeUrl}
                  </div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ToggleSwitch on={comp.enabled} onChange={(v) => toggleCompetitor(comp.id, v)} small />
                <button style={{ ...S.btnGhost, padding: "5px 8px" }} onClick={() => startEdit(comp)}><Edit2 size={13} /></button>
                <button style={{ ...S.btnDanger, padding: "5px 8px" }} onClick={() => del(comp.id)}><Trash2 size={13} /></button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 9: UI Preferences
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function UIPreferencesSection() {
  const { settings, update } = useAppSettings();
  const ui = settings.uiPreferences;

  function set<K extends keyof typeof ui>(k: K, v: (typeof ui)[K]) {
    update("uiPreferences", { ...ui, [k]: v });
  }

  return (
    <div>
      <div style={{ ...S.card, marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>Layout</div>
        {([
          ["compactMode", "Compact Mode"],
          ["showKPISparklines", "Show KPI Sparklines"],
          ["animationsEnabled", "Animations Enabled"],
          ["sidebarCollapsed", "Sidebar Collapsed"],
        ] as [keyof typeof ui, string][]).map(([k, label]) => (
          <div key={k as string} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontSize: 13, color: "var(--text-1)" }}>{label}</span>
            <ToggleSwitch on={ui[k] as boolean} onChange={(v) => set(k, v as (typeof ui)[typeof k])} small />
          </div>
        ))}
      </div>
      <div style={S.card}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>Display</div>
        <div style={{ marginBottom: 14 }}>
          <span style={S.label}>Default Date Range</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(["7d", "30d", "90d", "ytd"] as const).map((v) => (
              <button key={v} onClick={() => set("defaultDateRange", v)} style={{
                padding: "6px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, border: "1px solid", cursor: "pointer",
                background: ui.defaultDateRange === v ? "var(--accent)" : "var(--surface-2)",
                color: ui.defaultDateRange === v ? "#fff" : "var(--text-2)",
                borderColor: ui.defaultDateRange === v ? "var(--accent)" : "var(--border)",
              }}>
                {v.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <span style={S.label}>Density Level</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(["comfortable", "compact", "spacious"] as const).map((v) => (
              <button key={v} onClick={() => set("densityLevel", v)} style={{
                padding: "6px 14px", borderRadius: 6, fontSize: 12, fontWeight: 500, border: "1px solid", cursor: "pointer",
                textTransform: "capitalize" as const,
                background: ui.densityLevel === v ? "var(--accent)" : "var(--surface-2)",
                color: ui.densityLevel === v ? "#fff" : "var(--text-2)",
                borderColor: ui.densityLevel === v ? "var(--accent)" : "var(--border)",
              }}>
                {v}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span style={S.label}>Accent Color</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 6, background: ui.colorAccent, border: "2px solid var(--border-strong)", flexShrink: 0, cursor: "pointer", position: "relative" }}>
              <input type="color" value={ui.colorAccent} onChange={(e) => set("colorAccent", e.target.value)}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }}
              />
            </div>
            <input style={{ ...S.input, width: 120 }} value={ui.colorAccent} onChange={(e) => set("colorAccent", e.target.value)} placeholder="#5B5CF6" maxLength={7} />
            <div style={{ display: "flex", gap: 6 }}>
              {["#5B5CF6", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#EC4899"].map((c) => (
                <button key={c} onClick={() => set("colorAccent", c)} title={c} style={{
                  width: 22, height: 22, borderRadius: 4, background: c, cursor: "pointer", padding: 0,
                  border: ui.colorAccent === c ? "2px solid #fff" : "2px solid transparent",
                }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Section 10: Debug Tools
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function DebugToolsSection({ showToast, onResetAll }: { showToast: (m: string) => void; onResetAll: () => void }) {
  const { settings, update } = useAppSettings();
  const dbg = settings.debug;
  const [confirmReset, setConfirmReset] = useState(false);
  const [apiStatus, setApiStatus] = useState<{ label: string; hasData: boolean; detail?: string }[]>([]);

  function setFlag(flag: string, val: boolean) {
    update("debug", { ...dbg, featureFlags: { ...dbg.featureFlags, [flag]: val } });
  }

  function setLogLevel(l: typeof dbg.logLevel) {
    update("debug", { ...dbg, logLevel: l });
  }

  function clearCache(label: string, key?: string) {
    if (key && typeof window !== "undefined") localStorage.removeItem(key);
    showToast(label + " cleared");
  }

  function exportDebugReport() {
    const report = { settings, localStorage_keys: typeof window !== "undefined" ? Object.keys(localStorage) : [], timestamp: new Date().toISOString() };
    navigator.clipboard.writeText(JSON.stringify(report, null, 2))
      .then(() => showToast("Debug report copied to clipboard"))
      .catch(() => showToast("Failed to copy to clipboard"));
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const vintageRaw = localStorage.getItem("pvz2-forecast-vintages-v1");
    let vintageCount = 0;
    try { if (vintageRaw) vintageCount = Object.keys(JSON.parse(vintageRaw)).length; } catch { /* ignore */ }
    const snowflakeKeys = Object.keys(localStorage).filter((k) => k.includes("snowflake") || k.includes("pvz2-kpi") || k.includes("pvz2-metrics"));
    const settingsRaw = localStorage.getItem("pvz2-pm-settings-v1");
    setApiStatus([
      { label: "Forecast Vintages (pvz2-forecast-vintages-v1)", hasData: vintageCount > 0, detail: vintageCount > 0 ? vintageCount + " vintage(s)" : "No data" },
      { label: "PM Settings (pvz2-pm-settings-v1)", hasData: !!settingsRaw, detail: settingsRaw ? (settingsRaw.length / 1024).toFixed(1) + " KB" : "Using defaults" },
      { label: "Snowflake / KPI Cache", hasData: snowflakeKeys.length > 0, detail: snowflakeKeys.length > 0 ? snowflakeKeys.length + " key(s)" : "No cached data" },
    ]);
  }, []);

  return (
    <div>
      <div style={{ ...S.card, marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>Feature Flags</div>
        {Object.entries(dbg.featureFlags).map(([flag, val]) => (
          <div key={flag} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontSize: 13, color: "var(--text-1)" }}>
              {flag.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
            </span>
            <ToggleSwitch on={val} onChange={(v) => setFlag(flag, v)} small />
          </div>
        ))}
      </div>
      <div style={{ ...S.card, marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 10 }}>Log Level</div>
        <div style={{ display: "flex", gap: 6 }}>
          {(["error", "warn", "info", "debug"] as const).map((l) => (
            <button key={l} onClick={() => setLogLevel(l)} style={{
              padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 500, border: "1px solid", cursor: "pointer",
              textTransform: "uppercase" as const,
              background: dbg.logLevel === l ? "var(--accent)" : "var(--surface-2)",
              color: dbg.logLevel === l ? "#fff" : "var(--text-2)",
              borderColor: dbg.logLevel === l ? "var(--accent)" : "var(--border)",
            }}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div style={{ ...S.card, marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>Actions</div>
        <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8 }}>
          <button style={S.btnGhost} onClick={() => showToast("All data refreshed")}><RefreshCw size={13} /> Refresh All Data</button>
          <button style={S.btnGhost} onClick={() => clearCache("YouTube cache", "pvz2-youtube-cache")}><Trash2 size={13} /> Clear YouTube Cache</button>
          <button style={S.btnGhost} onClick={() => clearCache("Coverage cache", "pvz2-coverage-cache")}><Trash2 size={13} /> Clear Coverage Cache</button>
          <button style={S.btnGhost} onClick={exportDebugReport}><Clipboard size={13} /> Export Debug Report</button>
          {!confirmReset ? (
            <button style={S.btnDanger} onClick={() => setConfirmReset(true)}><RotateCcw size={13} /> Reset All Settings</button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: "var(--red-text)" }}>This will wipe all settings. Sure?</span>
              <button style={{ ...S.btnDanger, fontSize: 12 }} onClick={() => { onResetAll(); setConfirmReset(false); }}><Check size={13} /> Confirm</button>
              <button style={S.btnGhost} onClick={() => setConfirmReset(false)}><X size={13} /> Cancel</button>
            </div>
          )}
        </div>
      </div>
      <div style={S.card}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 12 }}>API / Integration Status</div>
        <table style={{ width: "100%", borderCollapse: "collapse" as const, fontSize: 12 }}>
          <thead>
            <tr>
              {["Integration", "Status", "Detail"].map((h) => (
                <th key={h} style={{ textAlign: "left" as const, padding: "6px 8px", color: "var(--text-3)", fontWeight: 600, borderBottom: "1px solid var(--border)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {apiStatus.map((row) => (
              <tr key={row.label}>
                <td style={{ padding: "8px 8px", color: "var(--text-1)", borderBottom: "1px solid var(--border)" }}>{row.label}</td>
                <td style={{ padding: "8px 8px", borderBottom: "1px solid var(--border)" }}>
                  {row.hasData
                    ? <span style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--green-text)" }}><CheckCircle2 size={13} /> Has data</span>
                    : <span style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-3)" }}><AlertCircle size={13} /> Empty</span>
                  }
                </td>
                <td style={{ padding: "8px 8px", color: "var(--text-3)", borderBottom: "1px solid var(--border)" }}>{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Save / Reset bar
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function SaveBar({ isDirty, onSave, onResetSection, onResetAll, currentSection }: {
  isDirty: boolean; onSave: () => void; onResetSection: () => void; onResetAll: () => void; currentSection: string;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div style={{
      position: "sticky", top: 0, zIndex: 20,
      background: "var(--bg)", borderBottom: "1px solid var(--border)",
      padding: "10px 24px", display: "flex", alignItems: "center", gap: 10,
    }}>
      {isDirty && (
        <span style={{
          display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#f97316", fontWeight: 600,
          background: "rgba(249,115,22,0.1)", padding: "4px 10px", borderRadius: 20, border: "1px solid rgba(249,115,22,0.25)",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f97316", display: "inline-block" }} />
          Unsaved changes
        </span>
      )}
      <div style={{ flex: 1 }} />
      <button style={S.btnGhost} onClick={onResetSection}>
        <RotateCcw size={13} /> Reset {currentSection}
      </button>
      {!confirmReset ? (
        <button style={{ ...S.btnDanger, fontSize: 12, padding: "6px 12px" }} onClick={() => setConfirmReset(true)}>
          Reset All
        </button>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, color: "var(--red-text)" }}>Reset all settings?</span>
          <button style={{ ...S.btnDanger, fontSize: 12, padding: "5px 10px" }} onClick={() => { onResetAll(); setConfirmReset(false); }}><Check size={13} /> Yes</button>
          <button style={{ ...S.btnGhost, fontSize: 12, padding: "5px 10px" }} onClick={() => setConfirmReset(false)}><X size={13} /> No</button>
        </div>
      )}
      <button style={{ ...S.btnPrimary, opacity: isDirty ? 1 : 0.5, cursor: isDirty ? "pointer" : "default" }} onClick={onSave}>
        <Save size={14} /> Save Changes
      </button>
    </div>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Main ControlCenter export
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function ControlCenter() {
  const { settings, isDirty, save, reset, update } = useAppSettings();
  const [activeSection, setActiveSection] = useState<SectionId>("home");
  const { msg: toastMsg, show: showToast } = useToast();

  void settings; // used by child sections via useAppSettings()
  void update;

  const currentMeta = SECTIONS.find((s) => s.id === activeSection)!;

  const sectionKeyMap: Partial<Record<SectionId, keyof typeof settings>> = {
    home: "homeWidgets",
    tabs: "enabledTabs",
    coverage: "coverageSources",
    youtube: "youtubeSettings",
    planActual: "planActual",
    export: "exportPresets",
    competitors: "competitors",
    ui: "uiPreferences",
    debug: "debug",
  };

  function handleResetSection() {
    const key = sectionKeyMap[activeSection];
    if (key) reset(key);
    showToast(currentMeta.label + " reset to defaults");
  }

  function handleResetAll() {
    reset();
    showToast("All settings reset to defaults");
  }

  function handleSave() {
    save();
    showToast("Settings saved");
  }

  const renderSection = () => {
    switch (activeSection) {
      case "home":       return <HomeControlsSection />;
      case "tabs":       return <TabsSection />;
      case "coverage":   return <CoverageSourcesSection />;
      case "youtube":    return <YouTubeFeedSection />;
      case "forecast":   return <ForecastFilesSection />;
      case "planActual": return <PlanActualSection />;
      case "export":     return <ExportCenterSection showToast={showToast} />;
      case "competitors":return <CompetitorsSection />;
      case "ui":         return <UIPreferencesSection />;
      case "debug":      return <DebugToolsSection showToast={showToast} onResetAll={handleResetAll} />;
      default:           return null;
    }
  };

  return (
    <div style={{ display: "flex", height: "100%", minHeight: 0, background: "var(--bg)", fontFamily: "inherit" }}>
      {/* Sidebar */}
      <nav style={{
        width: 220, flexShrink: 0, borderRight: "1px solid var(--border)",
        background: "var(--surface-1)", overflowY: "auto" as const,
        padding: "16px 0", display: "flex", flexDirection: "column" as const, gap: 2,
      }}>
        <div style={{
          padding: "0 16px 14px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em",
          textTransform: "uppercase" as const, color: "var(--text-3)",
          borderBottom: "1px solid var(--border)", marginBottom: 8,
        }}>
          Control Center
        </div>
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button key={sec.id} onClick={() => setActiveSection(sec.id)} style={{
              display: "flex", alignItems: "center", gap: 9, padding: "8px 16px",
              margin: "0 8px", borderRadius: 6,
              background: isActive ? "rgba(91,92,246,0.12)" : "transparent",
              border: "none", cursor: "pointer",
              color: isActive ? "var(--accent)" : "var(--text-2)",
              fontSize: 13, fontWeight: isActive ? 600 : 400,
              textAlign: "left" as const, width: "calc(100% - 16px)",
              transition: "background 0.15s, color 0.15s",
            }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--text-1)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)";
                }
              }}
            >
              <Icon size={15} />
              {sec.label}
            </button>
          );
        })}
      </nav>

      {/* Right Panel */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" as const, minWidth: 0, overflowY: "auto" as const }}>
        <SaveBar isDirty={isDirty} onSave={handleSave} onResetSection={handleResetSection} onResetAll={handleResetAll} currentSection={currentMeta.label} />
        <div style={{ padding: "24px 28px 0" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <h2 style={S.sectionTitle}>{currentMeta.label}</h2>
              <p style={S.sectionDesc}>{currentMeta.desc}</p>
            </div>
            <Tip text={currentMeta.tip} />
          </div>
        </div>
        <div style={{ padding: "0 28px 40px" }}>
          {renderSection()}
        </div>
      </div>

      <Toast msg={toastMsg} />
    </div>
  );
}
`;

writeFileSync(DIR + '/ControlCenter.tsx', CONTENT, 'utf8');
console.log('âœ“ Created ControlCenter.tsx');
console.log('');
console.log('Done! You can now delete this setup script if you like.');
