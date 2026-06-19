"use client";

import { useState, useEffect, useCallback } from "react";
import type { STData, STSalesRow, STAppData } from "@/lib/sensor-tower-types";

export type { STData, STSalesRow, STAppData };

export interface UseSensorTowerResult {
  data:      STData | null;
  loading:   boolean;
  error:     string | null;
  cached:    boolean;
  fetchedAt: string | null;
  refresh:   () => void;
}

export function useSensorTower(): UseSensorTowerResult {
  const [data,      setData]      = useState<STData | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string | null>(null);
  const [cached,    setCached]    = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [tick,      setTick]      = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/sensor-tower")
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((json: STData) => {
        if (cancelled) return;
        setData(json);
        setCached(json.cached ?? false);
        setFetchedAt(json.fetchedAt ?? null);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [tick]);

  return { data, loading, error, cached, fetchedAt, refresh };
}

