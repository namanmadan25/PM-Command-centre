"use client";

import { useState, useEffect, useCallback } from "react";
import type { RedditAPIPost } from "@/app/api/reddit/route";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export type { RedditAPIPost };

interface UseRedditResult {
  posts: RedditAPIPost[];
  loading: boolean;
  error: string | null;
  fetchedAt: number | null;
  cached: boolean;
  refresh: () => void;
}

export function useReddit(limit = 25): UseRedditResult {
  const cacheKey = `reddit-${limit}`;
  const hit = getCached<{ posts: RedditAPIPost[]; fetchedAt: number }>(cacheKey);

  const [posts,     setPosts]     = useState<RedditAPIPost[]>(hit?.data.posts ?? []);
  const [loading,   setLoading]   = useState(!hit);
  const [error,     setError]     = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number | null>(hit?.data.fetchedAt ?? null);
  const [cached,    setCachedFlag] = useState(!!hit);
  const [tick,      setTick]      = useState(0);

  const refresh = useCallback(() => {
    clearCached(cacheKey);
    setTick((t) => t + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    if (tick === 0 && getCached(cacheKey)) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/reddit?limit=${limit}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.error && (!data.posts || data.posts.length === 0)) {
          setError(data.error);
        } else {
          const ft = data.fetchedAt ?? Date.now();
          setCached(cacheKey, { posts: data.posts ?? [], fetchedAt: ft }, new Date(ft).toISOString());
          setPosts(data.posts ?? []);
          setFetchedAt(ft);
          setCachedFlag(data.cached ?? false);
          if (data.error) setError(`Stale cache served — ${data.error}`);
        }
      })
      .catch((e) => { if (!cancelled) setError(String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, tick]);

  return { posts, loading, error, fetchedAt, cached, refresh };
}

