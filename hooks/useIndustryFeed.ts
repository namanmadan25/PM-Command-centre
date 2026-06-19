"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import type { Article, RSSSourceDef } from "@/app/api/industry-feed/route";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export type { Article, RSSSourceDef };

interface FeedData {
  articles: Article[];
  sources: RSSSourceDef[];
  suggestedSources: RSSSourceDef[];
  totalSources: number;
  sourcesWithData: number;
  fetchedAt: number;
}

interface UseIndustryFeedResult {
  articles: Article[];
  sources: RSSSourceDef[];
  suggestedSources: RSSSourceDef[];
  totalSources: number;
  sourcesWithData: number;
  loading: boolean;
  error: string | null;
  fetchedAt: number | null;
  refresh: () => void;
}

export function useIndustryFeed(customSources: RSSSourceDef[] = []): UseIndustryFeedResult {
  const sourcesKey  = JSON.stringify(customSources);
  const cacheKey    = `industry-feed-${sourcesKey}`;
  const hit         = getCached<{ main: FeedData; custom: Article[] }>(cacheKey);

  const [data,          setData]          = useState<FeedData | null>(hit?.data.main ?? null);
  const [customArticles, setCustomArticles] = useState<Article[]>(hit?.data.custom ?? []);
  const [loading,       setLoading]       = useState(!hit);
  const [error,         setError]         = useState<string | null>(null);
  const [tick,          setTick]          = useState(0);

  const fetchData = useCallback(async () => {
    if (tick === 0 && getCached(cacheKey)) return;

    setLoading(true);
    setError(null);
    try {
      const sources: RSSSourceDef[] = JSON.parse(sourcesKey);
      const mainPromise = fetch("/api/industry-feed").then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<FeedData>;
      });

      const customPromise = sources.length > 0
        ? fetch("/api/fetch-rss", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sources }),
          })
            .then((r) => r.ok ? r.json() : { articles: [] })
            .then((j) => j.articles as Article[])
        : Promise.resolve<Article[]>([]);

      const [mainData, customData] = await Promise.all([mainPromise, customPromise]);
      setCached(cacheKey, { main: mainData, custom: customData });
      setData(mainData);
      setCustomArticles(customData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load feed");
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourcesKey, tick]);

  const refresh = useCallback(() => {
    clearCached(cacheKey);
    setTick(t => t + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const mergedArticles = useMemo(() => {
    if (customArticles.length === 0) return data?.articles ?? [];
    const seen = new Set<string>((data?.articles ?? []).map((a) => a.id));
    const newCustom = customArticles.filter((a) => !seen.has(a.id));
    return [...(data?.articles ?? []), ...newCustom].sort((a, b) => b.pubDate - a.pubDate);
  }, [data?.articles, customArticles]);

  return {
    articles: mergedArticles,
    sources: data?.sources ?? [],
    suggestedSources: data?.suggestedSources ?? [],
    totalSources: (data?.totalSources ?? 0) + customSources.length,
    sourcesWithData: data?.sourcesWithData ?? 0,
    loading,
    error,
    fetchedAt: data?.fetchedAt ?? null,
    refresh,
  };
}

