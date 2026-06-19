"use client";

import { useState, useEffect, useCallback } from "react";

export interface STReview {
  id:        string;
  platform:  "ios" | "android";
  date:      string;
  rating:    number;
  country:   string;
  username:  string;
  title:     string | null;
  version:   string;
  tags:      string[];
  content:   string;
  sentiment: "happy" | "unhappy" | "neutral";
  language:  string;
}

export interface STReviewStats {
  total:            number;
  happy:            number;
  unhappy:          number;
  neutral:          number;
  tagBreakdown:     Record<string, number>;
  countryBreakdown: Record<string, number>;
  ratingBreakdown:  Record<number, number>;
  avgRating:        number;
}

export interface STReviewsData {
  reviews:      STReview[];
  stats:        STReviewStats;
  fetchedAt:    string;
  cached:       boolean;
  fetchErrors?: string[];
}

export interface UseSTReviewsResult {
  data:      STReviewsData | null;
  loading:   boolean;
  error:     string | null;
  refresh:   () => void;
}

export function useSTReviews(): UseSTReviewsResult {
  const [data,    setData]    = useState<STReviewsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [tick,    setTick]    = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/st-reviews")
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((json: STReviewsData) => {
        if (cancelled) return;
        setData(json);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [tick]);

  return { data, loading, error, refresh };
}
