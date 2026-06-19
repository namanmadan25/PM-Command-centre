"use client";

import { useState, useEffect, useCallback } from "react";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export interface SnowflakeRow {
  date: string;
  metrics: Record<string, number>;
}

export interface UseSnowflakeKPIsResult {
  rows: SnowflakeRow[];
  columns: string[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  lastFetchedAt: string | null;
}

const KPI_QUERY = `
SELECT
  f.Date                                                                AS START_DATE,
  COUNT(DISTINCT f.PvZPopCapID)                                         AS DAU,
  COUNT(DISTINCT CASE WHEN f.Days = 0 THEN f.PvZPopCapID END)           AS INSTALLS,
  COUNT(DISTINCT CASE WHEN f.Sales_USD > 0 THEN f.PvZPopCapID END)      AS SPENDERS,
  SUM(f.Sales_USD)                                                      AS MTX_REVENUE,
  CASE WHEN COUNT(DISTINCT f.PvZPopCapID) > 0
       THEN SUM(f.Sales_USD) / COUNT(DISTINCT f.PvZPopCapID) END        AS MTX_ARPU,
  CASE WHEN COUNT(DISTINCT f.PvZPopCapID) > 0
       THEN COUNT(DISTINCT CASE WHEN f.Sales_USD > 0 THEN f.PvZPopCapID END)
            / COUNT(DISTINCT f.PvZPopCapID) END                         AS CONVERSION
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
LEFT JOIN SLINGSHOT.PVZ2.PVZ2_CHEATERS c
  ON f.PvZPopCapID = c.PlayerID AND f.Date = c.Date
WHERE c.PlayerID IS NULL
GROUP BY f.Date
ORDER BY f.Date DESC
`;

const CACHE_KEY = "snowflake-kpis";

export function useSnowflakeKPIs(): UseSnowflakeKPIsResult {
  const cached = getCached<{ rows: SnowflakeRow[]; columns: string[] }>(CACHE_KEY);

  const [rows,          setRows]          = useState<SnowflakeRow[]>(cached?.data.rows ?? []);
  const [columns,       setColumns]       = useState<string[]>(cached?.data.columns ?? []);
  const [loading,       setLoading]       = useState(!cached);
  const [error,         setError]         = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(cached?.fetchedAt ?? null);
  const [tick,          setTick]          = useState(0);

  const refresh = useCallback(() => {
    clearCached(CACHE_KEY);
    setTick(t => t + 1);
  }, []);

  useEffect(() => {
    // If we already have cached data and this is the initial mount (tick === 0), skip fetch
    if (tick === 0 && getCached(CACHE_KEY)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/snowflake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql: KPI_QUERY }),
    })
      .then(r => r.json())
      .then((data: { rows?: Record<string, unknown>[]; columns?: string[]; cachedAt?: string; error?: string }) => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);

        const rawRows = data.rows ?? [];
        const normalized: SnowflakeRow[] = rawRows.map(r => {
          const metrics: Record<string, number> = {};
          for (const [k, v] of Object.entries(r)) {
            if (k.toUpperCase() === "START_DATE") continue;
            const num = typeof v === "number" ? v : parseFloat(String(v ?? 0));
            metrics[k.toLowerCase()] = num;
          }
          return {
            date: (() => {
              const raw = r["START_DATE"] ?? r["start_date"];
              if (raw instanceof Date) return raw.toISOString().slice(0, 10);
              return String(raw ?? "").slice(0, 10);
            })(),
            metrics,
          };
        });
        const cols = (data.columns ?? []).filter(c => c.toUpperCase() !== "START_DATE").map(c => c.toLowerCase());
        const fetchedAt = data.cachedAt ?? new Date().toISOString();

        setCached(CACHE_KEY, { rows: normalized, columns: cols }, fetchedAt);
        setRows(normalized);
        setColumns(cols);
        setLastFetchedAt(fetchedAt);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [tick]);

  return { rows, columns, loading, error, refresh, lastFetchedAt };
}

