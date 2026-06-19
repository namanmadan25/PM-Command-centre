"use client";

import { useState, useEffect, useCallback } from "react";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export interface AdMetricsRow {
  DATE: string;
  PLATFORM: string;
  EA2_REVENUE: number;
  EA2_IMPRESSIONS: number;
  EA2_ECPM: number;
  AUTOPLAY_REVENUE: number;
  AUTOPLAY_IMPRESSIONS: number;
  AUTOPLAY_ECPM: number;
  OFFERWALL_REVENUE: number;
  OFFERWALL_IMPRESSIONS: number;
  OFFERWALL_ECPM: number;
  TOTAL_AD_REVENUE: number;
  TOTAL_IMPRESSIONS: number;
  TOTAL_ECPM: number;
  DEU: number | null;
  IMPRESSIONS_PER_DEU: number | null;
}

export interface UseAdMetricsResult {
  rows: AdMetricsRow[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  lastFetchedAt: string | null;
}

function buildQuery(startDate: string, endDate: string): string {
  return `
WITH ads AS (
    SELECT
        Date,
        UPPER(OSName) AS PLATFORM,
        SUM(CASE WHEN AdType = 'rewardedvideo' AND Result = 'Shown' THEN 1 ELSE 0 END) AS REWARDED_SHOWN,
        SUM(CASE WHEN AdType = 'rewardedvideo' AND Result = 'Completed' THEN 1 ELSE 0 END) AS REWARDED_COMPLETED,
        SUM(CASE WHEN AdType = 'rewardedvideo' AND Result = 'Clicked' THEN 1 ELSE 0 END) AS REWARDED_CLICKED,
        SUM(CASE WHEN AdType = 'interstitial' AND Result = 'Shown' THEN 1 ELSE 0 END) AS INTERSTITIAL_SHOWN,
        SUM(CASE WHEN AdType = 'interstitial' AND Result = 'Completed' THEN 1 ELSE 0 END) AS INTERSTITIAL_COMPLETED,
        SUM(CASE WHEN AdType = 'interstitial' AND Result = 'Clicked' THEN 1 ELSE 0 END) AS INTERSTITIAL_CLICKED,
        SUM(CASE WHEN Result = 'Shown' THEN 1 ELSE 0 END) AS TOTAL_IMPRESSIONS,
        SUM(CASE WHEN Result = 'Completed' THEN 1 ELSE 0 END) AS TOTAL_COMPLETED,
        COUNT(DISTINCT CASE WHEN Result = 'Shown' THEN PlayerID END) AS DEU
    FROM SLINGSHOT.PVZ2.NEW_ADPLAY
    WHERE Date >= '${startDate}' AND Date <= '${endDate}'
    GROUP BY Date, UPPER(OSName)
)
SELECT
    a.Date                                                                          AS DATE,
    a.PLATFORM,
    0                                                                               AS EA2_REVENUE,
    a.REWARDED_SHOWN                                                                AS EA2_IMPRESSIONS,
    0                                                                               AS EA2_ECPM,
    0                                                                               AS AUTOPLAY_REVENUE,
    a.INTERSTITIAL_SHOWN                                                            AS AUTOPLAY_IMPRESSIONS,
    0                                                                               AS AUTOPLAY_ECPM,
    0                                                                               AS OFFERWALL_REVENUE,
    a.REWARDED_COMPLETED                                                            AS OFFERWALL_IMPRESSIONS,
    0                                                                               AS OFFERWALL_ECPM,
    0                                                                               AS TOTAL_AD_REVENUE,
    a.TOTAL_IMPRESSIONS,
    ROUND(CASE WHEN a.TOTAL_IMPRESSIONS > 0
          THEN a.TOTAL_COMPLETED * 100.0 / a.TOTAL_IMPRESSIONS ELSE 0 END, 2)      AS TOTAL_ECPM,
    a.DEU,
    ROUND(CASE WHEN a.DEU > 0 THEN a.TOTAL_IMPRESSIONS * 1.0 / a.DEU ELSE 0 END, 2) AS IMPRESSIONS_PER_DEU
FROM ads a
ORDER BY a.Date ASC, a.PLATFORM
`;
}

export function useAdMetrics(startDate: string, endDate: string): UseAdMetricsResult {
  const cacheKey = `ad-metrics-${startDate}-${endDate}`;
  const hit = getCached<AdMetricsRow[]>(cacheKey);

  const [rows,          setRows]          = useState<AdMetricsRow[]>(hit?.data ?? []);
  const [loading,       setLoading]       = useState(!hit && !!startDate && !!endDate);
  const [error,         setError]         = useState<string | null>(null);
  const [tick,          setTick]          = useState(0);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(hit?.fetchedAt ?? null);

  const refresh = useCallback(() => {
    clearCached(cacheKey);
    setTick(t => t + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    if (!startDate || !endDate) return;
    if (tick === 0 && getCached(cacheKey)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/snowflake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql: buildQuery(startDate, endDate) }),
    })
      .then(r => r.json())
      .then((data: { rows?: Record<string, unknown>[]; cachedAt?: string; error?: string }) => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);

        const parsed: AdMetricsRow[] = (data.rows ?? []).map(r => ({
          DATE: (() => {
            const raw = r["DATE"] ?? r["date"];
            if (raw instanceof Date) return raw.toISOString().slice(0, 10);
            return String(raw ?? "").slice(0, 10);
          })(),
          PLATFORM:             String(r["PLATFORM"] ?? r["platform"] ?? ""),
          EA2_REVENUE:          Number(r["EA2_REVENUE"]          ?? 0),
          EA2_IMPRESSIONS:      Number(r["EA2_IMPRESSIONS"]      ?? 0),
          EA2_ECPM:             Number(r["EA2_ECPM"]             ?? 0),
          AUTOPLAY_REVENUE:     Number(r["AUTOPLAY_REVENUE"]     ?? 0),
          AUTOPLAY_IMPRESSIONS: Number(r["AUTOPLAY_IMPRESSIONS"] ?? 0),
          AUTOPLAY_ECPM:        Number(r["AUTOPLAY_ECPM"]        ?? 0),
          OFFERWALL_REVENUE:    Number(r["OFFERWALL_REVENUE"]    ?? 0),
          OFFERWALL_IMPRESSIONS:Number(r["OFFERWALL_IMPRESSIONS"]?? 0),
          OFFERWALL_ECPM:       Number(r["OFFERWALL_ECPM"]       ?? 0),
          TOTAL_AD_REVENUE:     Number(r["TOTAL_AD_REVENUE"]     ?? 0),
          TOTAL_IMPRESSIONS:    Number(r["TOTAL_IMPRESSIONS"]    ?? 0),
          TOTAL_ECPM:           Number(r["TOTAL_ECPM"]           ?? 0),
          DEU:                  r["DEU"] != null ? Number(r["DEU"]) : null,
          IMPRESSIONS_PER_DEU:  r["IMPRESSIONS_PER_DEU"] != null ? Number(r["IMPRESSIONS_PER_DEU"]) : null,
        }));

        const fetchedAt = data.cachedAt ?? new Date().toISOString();
        setCached(cacheKey, parsed, fetchedAt);
        setRows(parsed);
        setLastFetchedAt(fetchedAt);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, startDate, endDate]);

  return { rows, loading, error, refresh, lastFetchedAt };
}
