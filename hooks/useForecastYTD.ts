"use client";

import { useState, useEffect, useMemo } from "react";
import type { VintageStore } from "@/lib/types";
import { useRedashActuals } from "./useRedashActuals";
import { useAppSettings } from "./useAppSettings";

const STORAGE_KEY = "pvz2-forecast-vintages-v1";

export interface ForecastYTDMetric {
  label:    string;
  actual:   number | null;
  plan:     number | null;
  variance: number | null; // (actual - plan) / |plan| * 100
}

export interface ForecastYTDResult {
  loaded:       boolean;
  hasData:      boolean;
  vintageLabel: string;
  latestDate:   string | null;
  rdLoading:    boolean;
  rdError:      string | null;
  mtxRevenue:   ForecastYTDMetric;
  adRevenue:    ForecastYTDMetric;
  totalRevenue: ForecastYTDMetric;
  avgDau:       ForecastYTDMetric;
}

function calcVariance(actual: number | null, plan: number | null): number | null {
  if (actual == null || plan == null || plan === 0) return null;
  return ((actual - plan) / Math.abs(plan)) * 100;
}

// Same column-to-metric mapping used by ForecastModuleEA's Plan vs Actuals tab
function redashColToKey(col: string): "Total Revenue" | "MTX Revenue" | "Ad Revenue" | null {
  const c = col.toLowerCase();
  if (/total_rev|total.*revenue/.test(c)) return "Total Revenue";
  if (c === "revenue")                    return "MTX Revenue";
  if (/mtx|microtransaction/.test(c))     return "MTX Revenue";
  if (/ad_rev|ad.*revenue/.test(c))       return "Ad Revenue";
  return null;
}

function sumRdRows(
  rows: { date: string; metrics: Record<string, number> }[],
  col:  string,
  from: string,
  to:   string,
): number | null {
  const filtered = rows.filter(r => r.date >= from && r.date <= to);
  if (!filtered.length) return null;
  return filtered.reduce((s, r) => s + (r.metrics[col] ?? 0), 0);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sumCfField(rows: any[], field: string, capDate: string, ytdStart: string): number | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const planRows = rows.filter((r: any) =>
    (r.isEstimate || r.date >= ytdStart) && r.date >= ytdStart && r.date <= capDate
  );
  if (planRows.length === 0) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return planRows.reduce((s: number, r: any) => s + (typeof r[field] === "number" ? r[field] : 0), 0);
}

/**
 * Mirrors the Plan vs Actuals tab in ForecastModuleEA exactly:
 *   - Actuals from useRedashActuals() (same hook, same columns)
 *   - Plan from Excel cforecastRows in localStorage
 *   - Cap date = last Redash date
 */
export function useForecastYTD(): ForecastYTDResult {
  const { data: rdData, loading: rdLoading, error: rdError } = useRedashActuals();
  const { settings } = useAppSettings();
  const YTD_START = settings.gameSettings?.forecastYtdStart || "2026-03-25";

  const [loaded,       setLoaded]       = useState(false);
  const [vintageLabel, setVintageLabel] = useState("");
  const [hasVintage,   setHasVintage]   = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [planRows,     setPlanRows]     = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        // Try server-side store first
        let store: VintageStore | null = null;
        try {
          const res = await fetch("/api/forecast-store", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json() as VintageStore;
            if (Object.keys(data).length) store = data;
          }
        } catch { /* fall through to localStorage */ }

        if (!store) {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) { setLoaded(true); return; }
          store = JSON.parse(raw) as VintageStore;
        }

        const file = store.march ?? store.july ?? store.october ?? store.january;
        if (!file) { setLoaded(true); return; }
        setPlanRows(file.cforecastRows ?? []);
        setVintageLabel(file.vintageLabel ?? String(file.vintage ?? ""));
        setHasVintage(true);
      } catch {
        // ignore
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  return useMemo((): ForecastYTDResult => {
    const rdRows = rdData?.rows ?? [];
    const rdCols = rdData?.columns ?? [];

    // Cap = last Redash date (same logic as ForecastModuleEA)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rdDates = rdRows.map((r: any) => r.date).filter(Boolean).sort();
    const capDate = rdDates.length > 0 ? rdDates[rdDates.length - 1] : null;

    const empty = (label: string): ForecastYTDMetric => ({ label, actual: null, plan: null, variance: null });

    if (!loaded || !capDate) {
      return {
        loaded, hasData: false, vintageLabel, latestDate: capDate,
        mtxRevenue: empty("MTX Revenue"), adRevenue: empty("Ad Revenue"),
        totalRevenue: empty("Total Revenue"), avgDau: empty("Avg DAU"),
        rdLoading, rdError,
      };
    }

    // YTD-filtered Redash rows
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rdYTD = rdRows.filter((r: any) => r.date >= YTD_START && r.date <= capDate);

    // Map Redash columns exactly like ForecastModuleEA's redashColToKey
    const rdMtxCol   = rdCols.find((c: string) => c.toLowerCase() === "revenue")
                    ?? rdCols.find((c: string) => /mtx|microtransaction/i.test(c))
                    ?? null;
    const rdTotalCol = rdCols.find((c: string) => /total_rev|total.*revenue/i.test(c)) ?? null;
    const rdAdCol    = rdCols.find((c: string) => /ad_rev|ad.*revenue/i.test(c)) ?? null;
    const rdDauCol   = rdCols.find((c: string) => /^dau$|daily_active/i.test(c)) ?? null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sumCol = (col: string | null) => col && rdYTD.length > 0
      ? rdYTD.reduce((s: number, r: any) => s + (r.metrics[col] ?? 0), 0)
      : null;

    const actualMtx   = sumCol(rdMtxCol);
    const actualAd    = sumCol(rdAdCol);
    const actualTotal = rdTotalCol ? sumCol(rdTotalCol) : actualMtx; // same fallback as Forecast page
    const actualDau   = rdDauCol && rdYTD.length > 0
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? rdYTD.reduce((s: number, r: any) => s + (r.metrics[rdDauCol] ?? 0), 0) / rdYTD.length
      : null;

    // Plan from Excel cforecastRows capped at Redash cap date
    const planMtx   = hasVintage ? sumCfField(planRows, "mtxRevenue",   capDate, YTD_START) : null;
    const planAd    = hasVintage ? sumCfField(planRows, "adRevenue",    capDate, YTD_START) : null;
    const planTotal = hasVintage ? sumCfField(planRows, "totalRevenue", capDate, YTD_START) : null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const planDauF  = planRows.filter((r: any) => r.isEstimate && r.date >= YTD_START && r.date <= capDate);
    const planDau = planDauF.length > 0
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? planDauF.reduce((s: number, r: any) => s + (r.dau ?? 0), 0) / planDauF.length
      : null;

    return {
      loaded,
      hasData:      hasVintage || rdYTD.length > 0,
      vintageLabel,
      latestDate:   capDate,
      mtxRevenue:   { label: "MTX Revenue",  actual: actualMtx,   plan: planMtx,   variance: calcVariance(actualMtx,   planMtx)   },
      adRevenue:    { label: "Ad Revenue",    actual: actualAd,    plan: planAd,    variance: calcVariance(actualAd,    planAd)    },
      totalRevenue: { label: "Total Revenue", actual: actualTotal, plan: planTotal, variance: calcVariance(actualTotal, planTotal) },
      avgDau:       { label: "Avg DAU",       actual: actualDau,   plan: planDau,   variance: calcVariance(actualDau,   planDau)   },
      rdLoading,
      rdError,
    };
  }, [loaded, hasVintage, vintageLabel, planRows, rdData, rdLoading, rdError, YTD_START]);
}
