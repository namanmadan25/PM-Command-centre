"use client";

import { Alert, AlertSeverity } from "@/lib/types";
import { AlertTriangle, Info, XCircle, X, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { formatPercent } from "@/lib/utils";

const SEV: Record<AlertSeverity, {
  icon: typeof AlertTriangle;
  color: string;
  bg: string;
  border: string;
  dot: string;
}> = {
  critical: { icon: XCircle,       color: "var(--red-text)",   bg: "var(--red-dim)",   border: "rgba(239,68,68,0.15)",   dot: "var(--red)"   },
  warning:  { icon: AlertTriangle, color: "var(--amber-text)", bg: "var(--amber-dim)", border: "rgba(245,158,11,0.15)",  dot: "var(--amber)" },
  info:     { icon: Info,          color: "var(--accent-text)", bg: "var(--accent-dim)", border: "var(--accent-border)", dot: "var(--accent)" },
};

interface AlertWidgetProps {
  alerts: Alert[];
  maxVisible?: number;
  loading?: boolean;
}

export function AlertWidget({ alerts, maxVisible = 5, loading }: AlertWidgetProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState(false);

  if (loading) {
    return (
      <div className="space-y-1.5 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-12 rounded-md" style={{ background: "var(--surface-3)", border: "1px solid var(--border)" }} />
        ))}
      </div>
    );
  }

  const visible = alerts.filter((a) => !dismissed.has(a.id));
  const shown = expanded ? visible : visible.slice(0, maxVisible);
  const critCount = visible.filter((a) => a.severity === "critical").length;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-semibold" style={{ color: "var(--text-1)" }}>
            Alerts
          </span>
          {critCount > 0 && (
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
              style={{ background: "var(--red-dim)", color: "var(--red-text)" }}
            >
              {critCount} critical
            </span>
          )}
        </div>
        {visible.length > maxVisible && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[11px] transition-colors"
            style={{ color: "var(--text-3)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; }}
          >
            {expanded ? "Show less" : `+${visible.length - maxVisible} more`}
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <AnimatePresence>
          {shown.map((alert) => {
            const cfg = SEV[alert.severity];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-start gap-2.5 px-3 py-2.5 rounded-md"
                style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
              >
                <Icon className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: cfg.color }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[12px] font-medium" style={{ color: "var(--text-1)" }}>{alert.title}</p>
                    {alert.delta !== undefined && (
                      <span
                        className="text-[11px] flex items-center gap-0.5 font-medium"
                        style={{ color: alert.delta < 0 ? "var(--red-text)" : "var(--green-text)" }}
                      >
                        {alert.delta < 0 ? <TrendingDown className="w-2.5 h-2.5" /> : <TrendingUp className="w-2.5 h-2.5" />}
                        {formatPercent(alert.delta)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] mt-0.5 line-clamp-1" style={{ color: "var(--text-3)" }}>
                    {alert.description}
                  </p>
                </div>
                <button
                  onClick={() => setDismissed((p) => new Set([...p, alert.id]))}
                  className="flex-shrink-0 mt-0.5 transition-colors"
                  style={{ color: "var(--text-3)" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; }}
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {visible.length === 0 && (
          <p className="text-center py-6 text-[12px]" style={{ color: "var(--text-3)" }}>
            No active alerts
          </p>
        )}
      </div>
    </div>
  );
}
