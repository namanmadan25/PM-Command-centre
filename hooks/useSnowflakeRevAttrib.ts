"use client";

import { useState, useEffect, useCallback } from "react";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export interface RevAttribRow {
  date: string;
  category: string;
  grossRevenue: number;
  netRevenue: number;
}

export interface UseSnowflakeRevAttribResult {
  rows: RevAttribRow[];
  dates: string[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  lastFetchedAt: string | null;
}

const REV_ATTRIB_QUERY = `
SELECT
  e.Date                           AS PROCESSED_DATE,
  e.Type                           AS SPEND_CATEGORY,
  SUM(e.DollarAmount)              AS GROSS_REVENUE,
  SUM(e.DollarAmount)              AS NET_REVENUE
FROM SLINGSHOT.PVZ2.ECOMM e
WHERE e.ValidTransaction = TRUE
GROUP BY e.Date, e.Type
ORDER BY e.Date DESC, GROSS_REVENUE DESC
`;

const CACHE_KEY = "snowflake-rev-attrib-v3";

export function useSnowflakeRevAttrib(): UseSnowflakeRevAttribResult {
  const cached = getCached<{ rows: RevAttribRow[]; dates: string[] }>(CACHE_KEY);

  const [rows,          setRows]          = useState<RevAttribRow[]>(cached?.data.rows ?? []);
  const [dates,         setDates]         = useState<string[]>(cached?.data.dates ?? []);
  const [loading,       setLoading]       = useState(!cached);
  const [error,         setError]         = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(cached?.fetchedAt ?? null);
  const [tick,          setTick]          = useState(0);

  const refresh = useCallback(() => {
    clearCached(CACHE_KEY);
    setTick(t => t + 1);
  }, []);

  useEffect(() => {
    if (tick === 0 && getCached(CACHE_KEY)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/snowflake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql: REV_ATTRIB_QUERY }),
    })
      .then(r => r.json())
      .then((data: { rows?: Record<string, unknown>[]; cachedAt?: string; error?: string }) => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);

        const rawRows = data.rows ?? [];
        const toIsoDate = (raw: unknown): string => {
          if (raw instanceof Date) return raw.toISOString().slice(0, 10);
          const s = String(raw ?? "");
          // YYYYMMDD (no dashes) → YYYY-MM-DD
          if (/^\d{8}$/.test(s)) return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
          // already YYYY-MM-DD or YYYY-MM-DDThh:mm:ss
          return s.slice(0, 10);
        };
        const normalized: RevAttribRow[] = rawRows.map(r => {
          const dateStr = toIsoDate(r["PROCESSED_DATE"] ?? r["processed_date"] ?? "");
          return {
            date:         dateStr,
            category:     String(r["SPEND_CATEGORY"]  ?? r["spend_category"]  ?? ""),
            grossRevenue: parseFloat(String(r["GROSS_REVENUE"] ?? r["gross_revenue"] ?? 0)),
            netRevenue:   parseFloat(String(r["NET_REVENUE"]   ?? r["net_revenue"]   ?? 0)),
          };
        });

        const uniqueDates = [...new Set(normalized.map(r => r.date))]
          .filter(Boolean)
          .sort((a, b) => b.localeCompare(a));
        const fetchedAt = data.cachedAt ?? new Date().toISOString();

        setCached(CACHE_KEY, { rows: normalized, dates: uniqueDates }, fetchedAt);
        setRows(normalized);
        setDates(uniqueDates);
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

  return { rows, dates, loading, error, refresh, lastFetchedAt };
}

