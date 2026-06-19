"use client";

import { useState, useCallback, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ChartWidget } from "@/components/widgets/ChartWidget";
import { TableWidget } from "@/components/widgets/TableWidget";
import { mockForecastMetrics } from "@/lib/services/mock";
import { parseWorkbook, generateSampleWorkbook } from "@/lib/services/forecast";
import { ForecastMetric, ForecastUploadState } from "@/lib/types";
import { formatCurrency, formatNumber } from "@/lib/utils";
import {
  Upload, X, FileSpreadsheet, Download, CheckCircle2,
  TrendingUp, TrendingDown, Minus,
} from "lucide-react";

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtMetricValue(v: number, unit: ForecastMetric["unit"]): string {
  if (unit === "currency") return formatCurrency(v);
  if (unit === "percent")  return `${v.toFixed(2)}%`;
  return formatNumber(v);
}

function varianceColor(pct: number | undefined): string {
  if (pct == null) return "var(--text-3)";
  if (pct > 1)  return "var(--green-text)";
  if (pct < -1) return "var(--red-text)";
  return "var(--amber-text)";
}

function VarianceIcon({ pct }: { pct: number | undefined }) {
  if (pct == null) return <Minus style={{ width: 12, height: 12, color: "var(--text-3)" }} />;
  if (pct > 1)  return <TrendingUp  style={{ width: 12, height: 12, color: "var(--green-text)" }} />;
  if (pct < -1) return <TrendingDown style={{ width: 12, height: 12, color: "var(--red-text)" }} />;
  return <Minus style={{ width: 12, height: 12, color: "var(--amber-text)" }} />;
}

const SECTION_LABEL: React.CSSProperties = {
  fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--text-3)", marginBottom: 12,
};

const CARD: React.CSSProperties = {
  background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 10,
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function SummaryCard({ label, value, variance }: { label: string; value: string; variance?: string }) {
  return (
    <div style={{ ...CARD, padding: "14px 16px" }}>
      <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)" }}>{label}</p>
      <p style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-1)", marginTop: 4 }}>{value}</p>
      {variance && <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>{variance}</p>}
    </div>
  );
}

function UploadZone({ onFile }: { onFile: (f: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) return;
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
        padding: "36px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        cursor: "pointer",
        transition: "all 120ms",
      }}
    >
      <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Upload style={{ width: 18, height: 18, color: "var(--text-3)" }} />
      </div>
      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-1)" }}>Drop your forecast workbook here</p>
        <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 3 }}>
          Supports <strong style={{ color: "var(--text-2)" }}>.xlsx</strong> and <strong style={{ color: "var(--text-2)" }}>.xls</strong> — one sheet per metric
        </p>
      </div>
      <button
        style={{
          marginTop: 4, padding: "6px 14px", borderRadius: 6,
          background: "var(--surface-3)", border: "1px solid var(--border-strong)",
          fontSize: "12px", fontWeight: 500, color: "var(--text-1)", cursor: "pointer",
        }}
        onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
      >
        Browse file
      </button>
      <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
    </div>
  );
}

function MetricTabs({ metrics, active, onSelect }: { metrics: ForecastMetric[]; active: string; onSelect: (id: string) => void }) {
  return (
    <div style={{ display: "flex", gap: 4, padding: "2px", background: "var(--surface-2)", borderRadius: 8, border: "1px solid var(--border)", width: "fit-content" }}>
      {metrics.map((m) => {
        const isActive = m.id === active;
        return (
          <button
            key={m.id}
            onClick={() => onSelect(m.id)}
            style={{
              padding: "5px 12px", borderRadius: 6, fontSize: "12px", fontWeight: isActive ? 600 : 400,
              background: isActive ? "var(--surface-3)" : "transparent",
              border: isActive ? "1px solid var(--border-strong)" : "1px solid transparent",
              color: isActive ? "var(--text-1)" : "var(--text-2)",
              cursor: "pointer", transition: "all 80ms",
            }}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}

function VarianceHeatmap({ metric }: { metric: ForecastMetric }) {
  const withActual = metric.data.filter((d) => d.actual != null);
  if (withActual.length === 0) return null;

  const pcts = withActual.map((d) => d.variancePct ?? 0);
  const maxAbs = Math.max(...pcts.map(Math.abs), 0.1);

  return (
    <div>
      <p style={SECTION_LABEL}>Variance heatmap</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {withActual.map((d) => {
          const pct = d.variancePct ?? 0;
          const intensity = Math.min(Math.abs(pct) / maxAbs, 1);
          const bg = pct >= 0
            ? `rgba(34,197,94,${0.08 + intensity * 0.22})`
            : `rgba(239,68,68,${0.08 + intensity * 0.22})`;
          const border = pct >= 0
            ? `rgba(34,197,94,${0.2 + intensity * 0.3})`
            : `rgba(239,68,68,${0.2 + intensity * 0.3})`;
          return (
            <div
              key={d.date}
              style={{
                minWidth: 56, padding: "10px 8px", borderRadius: 8,
                background: bg, border: `1px solid ${border}`,
                textAlign: "center",
              }}
            >
              <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)" }}>{d.date}</p>
              <p style={{ fontSize: "13px", fontWeight: 700, color: pct >= 0 ? "var(--green-text)" : "var(--red-text)", marginTop: 2 }}>
                {pct >= 0 ? "+" : ""}{pct.toFixed(1)}%
              </p>
            </div>
          );
        })}
        {metric.data.filter((d) => d.actual == null).map((d) => (
          <div
            key={d.date}
            style={{
              minWidth: 56, padding: "10px 8px", borderRadius: 8,
              background: "var(--surface-2)", border: "1px solid var(--border)",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-3)" }}>{d.date}</p>
            <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>—</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ForecastModule() {
  const [uploadState, setUploadState] = useState<ForecastUploadState>({ status: "idle" });
  const [activeMetricId, setActiveMetricId] = useState(mockForecastMetrics[0].id);

  const allMetrics: ForecastMetric[] = uploadState.status === "success" && uploadState.sheets
    ? uploadState.sheets.map((s) => s.metric)
    : mockForecastMetrics;

  const active = allMetrics.find((m) => m.id === activeMetricId) ?? allMetrics[0];

  const handleFile = useCallback(async (file: File) => {
    setUploadState({ status: "parsing", fileName: file.name });
    try {
      const buffer = await file.arrayBuffer();
      const result = parseWorkbook(buffer);
      if (result.error || result.sheets.length === 0) {
        setUploadState({ status: "error", fileName: file.name, error: result.error ?? "No sheets parsed." });
      } else {
        setUploadState({ status: "success", fileName: file.name, sheets: result.sheets });
        setActiveMetricId(result.sheets[0].metric.id);
      }
    } catch (e) {
      setUploadState({ status: "error", fileName: file.name, error: String(e) });
    }
  }, []);

  const handleDownloadSample = () => {
    const buf = generateSampleWorkbook();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "pvz2_forecast_template.xlsx"; a.click();
    URL.revokeObjectURL(url);
  };

  const chartData = active.data.map((d) => ({
    label: d.date,
    Forecast: d.forecast,
    ...(d.actual != null ? { Actual: d.actual } : {}),
  }));

  const varianceChartData = active.data
    .filter((d) => d.variancePct != null)
    .map((d) => ({ label: d.date, Variance: d.variancePct! }));

  const tableData = active.data.map((d) => ({
    month: d.date,
    forecast: fmtMetricValue(d.forecast, active.unit),
    actual: d.actual != null ? fmtMetricValue(d.actual, active.unit) : "Pending",
    variance: d.variance != null ? fmtMetricValue(Math.abs(d.variance), active.unit) : "—",
    variancePct: d.variancePct != null ? (
      <span style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end", color: varianceColor(d.variancePct) }}>
        <VarianceIcon pct={d.variancePct} />
        {d.variancePct >= 0 ? "+" : ""}{d.variancePct.toFixed(1)}%
      </span>
    ) : <span style={{ color: "var(--text-3)" }}>—</span>,
  }));

  const bestMonth  = [...active.data].filter((d) => d.variancePct != null).sort((a, b) => (b.variancePct ?? 0) - (a.variancePct ?? 0))[0];
  const worstMonth = [...active.data].filter((d) => d.variancePct != null).sort((a, b) => (a.variancePct ?? 0) - (b.variancePct ?? 0))[0];

  return (
    <DashboardLayout title="Forecast" subtitle="Plan vs actuals — upload your workbook or browse mock data">
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

        {/* ── Upload / Status banner ── */}
        <section style={{ display: "grid", gap: 16, gridTemplateColumns: uploadState.status === "idle" ? "1fr" : "1.4fr 0.6fr" }}>
          {uploadState.status === "idle" || uploadState.status === "parsing" ? (
            <div>
              {uploadState.status === "parsing" ? (
                <div style={{ ...CARD, padding: "20px 24px", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--surface-3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileSpreadsheet style={{ width: 18, height: 18, color: "var(--accent)" }} />
                  </div>
                  <div>
                    <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-1)" }}>Parsing {uploadState.fileName}…</p>
                    <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>Detecting sheets and mapping columns</p>
                  </div>
                  <div style={{ marginLeft: "auto", width: 20, height: 20, border: "2px solid var(--accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                </div>
              ) : (
                <UploadZone onFile={handleFile} />
              )}
            </div>
          ) : null}

          {uploadState.status === "success" && (
            <div style={{ ...CARD, padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <CheckCircle2 style={{ width: 16, height: 16, color: "var(--green-text)" }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-1)" }}>{uploadState.fileName}</p>
                <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 1 }}>
                  {uploadState.sheets?.length} metric sheet{(uploadState.sheets?.length ?? 0) > 1 ? "s" : ""} parsed
                </p>
              </div>
              <button
                onClick={() => setUploadState({ status: "idle" })}
                style={{ width: 24, height: 24, borderRadius: 5, background: "var(--surface-3)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-3)", flexShrink: 0 }}
              >
                <X style={{ width: 12, height: 12 }} />
              </button>
            </div>
          )}

          {uploadState.status === "error" && (
            <div style={{ ...CARD, padding: "16px 20px", background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.2)" }}>
              <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--red-text)" }}>Parse error</p>
              <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 3 }}>{uploadState.error}</p>
              <button onClick={() => setUploadState({ status: "idle" })} style={{ marginTop: 10, fontSize: "11px", color: "var(--accent)", cursor: "pointer", background: "none", border: "none" }}>Try again</button>
            </div>
          )}

          {/* Download template */}
          <div style={{ ...CARD, padding: "16px 20px", display: "flex", flexDirection: "column", gap: 8, justifyContent: "center" }}>
            <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)" }}>Need a template?</p>
            <p style={{ fontSize: "11px", color: "var(--text-3)" }}>Download the sample workbook with Revenue and DAU sheets pre-filled.</p>
            <button
              onClick={handleDownloadSample}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 6, background: "var(--surface-3)", border: "1px solid var(--border-strong)", fontSize: "11px", fontWeight: 500, color: "var(--text-1)", cursor: "pointer", width: "fit-content" }}
            >
              <Download style={{ width: 12, height: 12 }} />
              Download template
            </button>
          </div>
        </section>

        {/* ── Metric tabs ── */}
        <section style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <MetricTabs metrics={allMetrics} active={active.id} onSelect={setActiveMetricId} />
          <p style={{ fontSize: "11px", color: "var(--text-3)" }}>
            {uploadState.status === "success" ? `From: ${uploadState.fileName}` : "Using mock data — upload workbook to use real forecast"}
          </p>
        </section>

        {/* ── YTD Summary cards ── */}
        <section>
          <p style={SECTION_LABEL}>YTD Summary</p>
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}>
            <SummaryCard
              label="YTD Forecast"
              value={fmtMetricValue(active.ytdForecast, active.unit)}
            />
            <SummaryCard
              label="YTD Actual"
              value={fmtMetricValue(active.ytdActual, active.unit)}
              variance={`${active.ytdVariancePct >= 0 ? "+" : ""}${active.ytdVariancePct.toFixed(1)}% vs plan`}
            />
            <SummaryCard
              label="Best Month"
              value={bestMonth?.date ?? "—"}
              variance={bestMonth ? `+${(bestMonth.variancePct ?? 0).toFixed(1)}% vs forecast` : undefined}
            />
            <SummaryCard
              label="Worst Month"
              value={worstMonth?.date ?? "—"}
              variance={worstMonth ? `${(worstMonth.variancePct ?? 0).toFixed(1)}% vs forecast` : undefined}
            />
          </div>
        </section>

        {/* ── Charts ── */}
        <section style={{ display: "grid", gap: 16, gridTemplateColumns: varianceChartData.length > 0 ? "1.4fr 0.6fr" : "1fr" }}>
          <ChartWidget
            title={`${active.label} — forecast vs actual`}
            subtitle="Monthly tracking"
            data={chartData}
            series={[
              { key: "Forecast", color: "var(--border-strong)" },
              { key: "Actual",   color: "var(--accent)" },
            ]}
            type="line"
            yFormatter={(v) => fmtMetricValue(v, active.unit)}
          />
          {varianceChartData.length > 0 && (
            <ChartWidget
              title="Variance %"
              subtitle="Actual vs plan delta"
              data={varianceChartData}
              series={[{ key: "Variance", color: "var(--amber)" }]}
              type="bar"
              yFormatter={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`}
            />
          )}
        </section>

        {/* ── Heatmap ── */}
        <section style={CARD as React.CSSProperties & object}>
          <div style={{ padding: "16px 20px" }}>
            <VarianceHeatmap metric={active} />
          </div>
        </section>

        {/* ── Variance table ── */}
        <section>
          <TableWidget
            title="Month-by-month breakdown"
            subtitle={`${active.label} — forecast, actuals, and variance`}
            columns={[
              { key: "month",       header: "Month"      },
              { key: "forecast",    header: "Forecast",   align: "right" },
              { key: "actual",      header: "Actual",     align: "right" },
              { key: "variance",    header: "Δ Absolute", align: "right" },
              { key: "variancePct", header: "Δ %",        align: "right" },
            ]}
            data={tableData as Record<string, unknown>[]}
          />
        </section>

      </div>
    </DashboardLayout>
  );
}
