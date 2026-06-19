"use client";

import { cn } from "@/lib/utils";
import { ReactNode } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

type ChartType = "area" | "bar" | "line";

interface SeriesConfig {
  key: string;
  color: string;
  label?: string;
}

interface ChartWidgetProps {
  title: string;
  subtitle?: string;
  data: Record<string, string | number>[];
  series: SeriesConfig[];
  type?: ChartType;
  height?: number;
  className?: string;
  loading?: boolean;
  yFormatter?: (v: number) => string;
  xKey?: string;
  headerRight?: ReactNode;
}

const TOOLTIP_STYLE = {
  background: "#1C1C1F",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "6px",
  fontSize: "12px",
  padding: "6px 10px",
  color: "#EBEBEF",
  boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
};

const AXIS_TICK = { fill: "rgba(255,255,255,0.2)", fontSize: 11 };
const GRID_STROKE = "rgba(255,255,255,0.05)";

export function ChartWidget({
  title,
  subtitle,
  data,
  series,
  type = "area",
  height = 200,
  className,
  loading,
  yFormatter = (v) => v.toLocaleString(),
  xKey = "label",
  headerRight,
}: ChartWidgetProps) {
  if (loading) {
    return (
      <div
        className={cn("rounded-lg p-4 animate-pulse", className)}
        style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
      >
        <div className="h-3.5 w-28 rounded mb-1.5" style={{ background: "rgba(255,255,255,0.06)" }} />
        <div className="h-2.5 w-40 rounded mb-5" style={{ background: "rgba(255,255,255,0.04)" }} />
        <div className="rounded" style={{ height, background: "rgba(255,255,255,0.03)" }} />
      </div>
    );
  }

  return (
    <div
      className={cn("rounded-lg p-4 transition-colors duration-100", className)}
      style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: "var(--text-1)" }}>{title}</h3>
          {subtitle && (
            <p className="text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>{subtitle}</p>
          )}
        </div>
        {headerRight && <div>{headerRight}</div>}
      </div>

      <ResponsiveContainer width="100%" height={height}>
        {type === "bar" ? (
          <BarChart data={data} margin={{ top: 0, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey={xKey} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={yFormatter} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => yFormatter(v)} />
            <Legend wrapperStyle={{ fontSize: "11px", color: "rgba(255,255,255,0.3)" }} />
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label ?? s.key} fill={s.color} radius={[3, 3, 0, 0]} />
            ))}
          </BarChart>
        ) : type === "line" ? (
          <LineChart data={data} margin={{ top: 0, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey={xKey} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={yFormatter} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => yFormatter(v)} />
            <Legend wrapperStyle={{ fontSize: "11px", color: "rgba(255,255,255,0.3)" }} />
            {series.map((s) => (
              <Line key={s.key} dataKey={s.key} name={s.label ?? s.key} stroke={s.color} strokeWidth={1.5} dot={false} />
            ))}
          </LineChart>
        ) : (
          <AreaChart data={data} margin={{ top: 0, right: 4, bottom: 0, left: 0 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`cw-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor={s.color} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey={xKey} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={yFormatter} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => yFormatter(v)} />
            <Legend wrapperStyle={{ fontSize: "11px", color: "rgba(255,255,255,0.3)" }} />
            {series.map((s) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label ?? s.key}
                stroke={s.color}
                strokeWidth={1.5}
                fill={`url(#cw-${s.key})`}
                dot={false}
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
