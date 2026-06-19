"use client";

import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { KPIMetric } from "@/lib/types";
import { TrendingUp, TrendingDown } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from "recharts";

interface KPIWidgetProps {
  metric: KPIMetric;
  index?: number;
  loading?: boolean;
}

function formatValue(metric: KPIMetric): string {
  if (metric.unit === "currency") return formatCurrency(metric.value);
  if (metric.unit === "percent") return formatPercent(metric.value, false);
  return formatNumber(metric.value);
}

export function KPIWidget({ metric, loading }: KPIWidgetProps) {
  if (loading) return <KPIWidgetSkeleton />;

  const up = metric.trend === "up";
  const down = metric.trend === "down";
  const wowUp = metric.wow >= 0;

  const sparkColor = up ? "var(--green)" : down ? "var(--red)" : "rgba(255,255,255,0.2)";
  const deltaColor = wowUp ? "var(--green-text)" : "var(--red-text)";
  const deltaBg    = wowUp ? "var(--green-dim)"  : "var(--red-dim)";

  return (
    <div
      className="rounded-lg p-4 transition-colors duration-100 group"
      style={{
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
      }}
    >
      {/* Label row */}
      <div className="flex items-center justify-between mb-3">
        <span
          className="text-[11px] font-medium uppercase tracking-widest"
          style={{ color: "var(--text-3)" }}
        >
          {metric.label}
        </span>
        <span
          className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded"
          style={{ color: deltaColor, background: deltaBg }}
        >
          {wowUp
            ? <TrendingUp className="w-2.5 h-2.5" />
            : <TrendingDown className="w-2.5 h-2.5" />
          }
          {wowUp ? "+" : ""}{formatPercent(metric.wow)}
        </span>
      </div>

      {/* Value */}
      <p
        className="text-[26px] font-bold tabular-nums leading-none mb-3"
        style={{ color: "var(--text-1)", letterSpacing: "-0.03em" }}
      >
        {formatValue(metric)}
      </p>

      {/* Sparkline */}
      <div className="h-10 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={metric.sparkline} margin={{ top: 1, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`spark-${metric.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor={sparkColor} stopOpacity={0.2} />
                <stop offset="100%" stopColor={sparkColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={sparkColor}
              strokeWidth={1.5}
              fill={`url(#spark-${metric.id})`}
              dot={false}
              isAnimationActive={false}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface-3)",
                border: "1px solid var(--border-strong)",
                borderRadius: "6px",
                fontSize: "11px",
                padding: "4px 8px",
                color: "var(--text-1)",
                boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              }}
              itemStyle={{ color: sparkColor }}
              formatter={(v: number) =>
                metric.unit === "currency" ? formatCurrency(v) : formatNumber(v)
              }
              labelStyle={{ display: "none" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-2">
        <span className="text-[11px]" style={{ color: "var(--text-3)" }}>
          {metric.trend === "up" ? "↑ Trending" : metric.trend === "down" ? "↓ Trending" : "→ Stable"}
        </span>
        <span
          className="text-[11px] font-medium tabular-nums"
          style={{ color: metric.vs4wAvg >= 0 ? "var(--green-text)" : "var(--red-text)" }}
        >
          {metric.vs4wAvg >= 0 ? "+" : ""}{formatPercent(metric.vs4wAvg)} 4w avg
        </span>
      </div>
    </div>
  );
}

function KPIWidgetSkeleton() {
  return (
    <div
      className="rounded-lg p-4 animate-pulse"
      style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
    >
      <div className="flex justify-between mb-3">
        <div className="h-2.5 w-14 rounded" style={{ background: "rgba(255,255,255,0.06)" }} />
        <div className="h-2.5 w-10 rounded" style={{ background: "rgba(255,255,255,0.06)" }} />
      </div>
      <div className="h-7 w-24 rounded mb-3" style={{ background: "rgba(255,255,255,0.06)" }} />
      <div className="h-10 rounded" style={{ background: "rgba(255,255,255,0.04)" }} />
    </div>
  );
}
