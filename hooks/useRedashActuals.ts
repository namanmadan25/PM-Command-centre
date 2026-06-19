"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export interface RedashRow {
  date:    string;
  metrics: Record<string, number>;
}

export interface RedashActualsData {
  rows:       RedashRow[];
  columns:    string[];
  queryId:    number | null;
  fetchedAt:  string;
  cached:     boolean;
  stale?:     boolean;
  error?:     string;
}

export interface UseRedashActualsResult {
  data:         RedashActualsData | null;
  loading:      boolean;
  refreshing:   boolean;
  error:        string | null;
  refresh:      () => void;
}

export function useRedashActuals(queryId?: number, startDate?: string, endDate?: string): UseRedashActualsResult {
  const cacheKey = `redash-${queryId ?? "default"}-${startDate ?? ""}-${endDate ?? ""}`;
  const hit      = getCached<RedashActualsData>(cacheKey);

  const [data,       setData]       = useState<RedashActualsData | null>(hit?.data ?? null);
  const [loading,    setLoading]    = useState(!hit);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [tick,       setTick]       = useState(0);
  const prevDataRef = useRef<RedashActualsData | null>(hit?.data ?? null);

  const refresh = useCallback(() => {
    clearCached(cacheKey);
    setTick((t) => t + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    if (tick === 0 && getCached(cacheKey)) return;

    let cancelled = false;

    const hasExisting = prevDataRef.current !== null;
    if (hasExisting) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const params = new URLSearchParams();
    if (queryId)   params.set("query_id", String(queryId));
    if (startDate) params.set("start", startDate);
    if (endDate)   params.set("end", endDate);
    const qs  = params.toString();
    const url = qs ? `/api/redash?${qs}` : "/api/redash";

    fetch(url)
      .then((r) => r.json())
      .then((json: RedashActualsData) => {
        if (cancelled) return;
        if (json.error) setError(json.error);
        setCached(cacheKey, json, json.fetchedAt);
        setData(json);
        prevDataRef.current = json;
        setLoading(false);
        setRefreshing(false);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
        setRefreshing(false);
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, queryId, startDate, endDate]);

  return { data, loading, refreshing, error, refresh };
}

