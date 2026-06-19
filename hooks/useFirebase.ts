"use client";

import { useCallback, useEffect, useState } from "react";
import type { FirebaseData } from "@/app/api/firebase/route";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export type { FirebaseData };

export interface FirebaseFilters {
  days: number;
  platform: "android" | "ios" | "all";
  version: string | null;
}

export interface UseFirebaseResult {
  data: FirebaseData | null;
  loading: boolean;
  error: string | null;
  cached: boolean;
  fetchedAt: string | null;
  refresh: () => void;
}

export function useFirebase(filters?: FirebaseFilters): UseFirebaseResult {
  const { days = 7, platform = "android", version = null } = filters ?? {};
  const cacheKey = `firebase-${days}-${platform}-${version ?? "all"}`;

  const hit = getCached<FirebaseData>(cacheKey);

  const [data,      setData]      = useState<FirebaseData | null>(hit?.data ?? null);
  const [loading,   setLoading]   = useState(!hit);
  const [error,     setError]     = useState<string | null>(null);
  const [cached,    setCachedFlag] = useState(!!hit);
  const [fetchedAt, setFetchedAt] = useState<string | null>(hit?.fetchedAt ?? null);
  const [tick,      setTick]      = useState(0);

  const refresh = useCallback(() => {
    clearCached(cacheKey);
    setTick((v) => v + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    if (tick === 0 && getCached(cacheKey)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ days: String(days), platform });
    if (version) params.set("version", version);

    fetch(`/api/firebase?${params}`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((json: FirebaseData & { error?: string; cached?: boolean }) => {
        if (cancelled) return;
        const fetchedAtVal = json.fetchedAt ?? new Date().toISOString();
        setCached(cacheKey, json, fetchedAtVal);
        setData(json);
        setCachedFlag(json.cached ?? false);
        setFetchedAt(fetchedAtVal);
        if (json.error) setError(json.error);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, days, platform, version]);

  return { data, loading, error, cached, fetchedAt, refresh };
}

