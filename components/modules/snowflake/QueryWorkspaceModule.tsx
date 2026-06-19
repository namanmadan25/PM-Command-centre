"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ChartWidget } from "@/components/widgets/ChartWidget";
import { TableWidget } from "@/components/widgets/TableWidget";
import { generateTrendData } from "@/lib/services/mock";
import { formatCurrency } from "@/lib/utils";

const savedQueries = [
  "DAU trend",
  "Revenue trend",
  "Offer performance",
  "Event performance",
  "Retention snapshot",
  "Conversion funnel",
];

export function QueryWorkspaceModule() {
  const trendData = generateTrendData(14);
  const sampleRows = trendData.slice(-7).map((row) => ({
    day: row.label,
    dau: Number(row.DAU).toLocaleString(),
    revenue: formatCurrency(Number(row.Revenue)),
  }));

  return (
    <DashboardLayout title="Queries" subtitle="Snowflake workspace">
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-950/60 p-4">
          <p className="text-sm font-semibold text-zinc-200">Saved queries</p>
          <div className="mt-4 space-y-2">
            {savedQueries.map((query) => (
              <button
                key={query}
                className="w-full rounded-xl border border-zinc-800/60 bg-zinc-900/70 px-4 py-3 text-left text-sm text-zinc-300 transition hover:border-zinc-700/80 hover:text-zinc-100"
              >
                {query}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-zinc-800/60 bg-zinc-950/60 p-4">
            <p className="text-sm font-semibold text-zinc-200">SQL editor</p>
            <pre className="mt-4 overflow-x-auto rounded-xl border border-zinc-800/60 bg-zinc-950 p-4 text-sm text-zinc-400">{`SELECT ds, dau, revenue
FROM analytics.daily_kpis
WHERE ds >= CURRENT_DATE - 14
ORDER BY ds;`}</pre>
          </section>

          <ChartWidget
            title="Query output"
            subtitle="Preview result as chart"
            data={trendData}
            series={[
              { key: "Revenue", color: "#60a5fa" },
            ]}
            yFormatter={(v) => formatCurrency(v)}
          />

          <TableWidget
            title="Result table"
            subtitle="Recent daily rows"
            columns={[
              { key: "day", header: "Day" },
              { key: "dau", header: "DAU", align: "right" },
              { key: "revenue", header: "Revenue", align: "right" },
            ]}
            data={sampleRows}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
