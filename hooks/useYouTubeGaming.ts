"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import type { ScoredYouTubeVideo, VideoFeedStats, VideoLibraryEntry, VideoFilterChip } from "@/lib/yt-types";
import { loadLibrary, saveLibrary, mergeIntoLibrary, getLibraryForCategory, pruneLibrary } from "@/lib/yt-library";
import { LEGACY_CATEGORIES } from "@/lib/yt-types";

export type { ScoredYouTubeVideo as YouTubeVideo };

const LS_KEY_FEEDBACK = "yt_video_feedback";

export interface VideoFeedbackEntry {
  videoId: string;
  channelId: string;
  channelTitle: string;
  videoTitle: string;
  action: "relevant" | "not_relevant";
  reason?: string;
  timestamp: number;
}

export interface AdjustedYouTubeVideo extends ScoredYouTubeVideo {
  adjustedScore: number;
  userFeedback?: "relevant" | "not_relevant";
}

interface UseYouTubeGamingResult {
  adjustedVideos: AdjustedYouTubeVideo[];
  loading: boolean;
  error: string | null;
  noKey: boolean;
  quotaExceeded: boolean;
  quotaMessage: string | null;
  fetchedAt: number | null;
  feedStats: VideoFeedStats | null;
  refresh: () => void;
  feedbackMap: Map<string, VideoFeedbackEntry>;
  markRelevant: (video: ScoredYouTubeVideo) => void;
  markNotRelevant: (video: ScoredYouTubeVideo, reason?: string) => void;
  // Library-based videos for legacy categories (may include older saved videos)
  getVideosForCategory: (category: VideoFilterChip) => AdjustedYouTubeVideo[];
  librarySize: number;
}

function loadFeedback(): Map<string, VideoFeedbackEntry> {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(LS_KEY_FEEDBACK) : null;
    if (!raw) return new Map();
    const arr: VideoFeedbackEntry[] = JSON.parse(raw);
    return new Map(arr.map((e) => [e.videoId, e]));
  } catch {
    return new Map();
  }
}

function saveFeedback(map: Map<string, VideoFeedbackEntry>) {
  try {
    localStorage.setItem(LS_KEY_FEEDBACK, JSON.stringify(Array.from(map.values())));
  } catch { /* ignore */ }
}

export function useYouTubeGaming(enabled = true): UseYouTubeGamingResult {
  const [videos, setVideos] = useState<ScoredYouTubeVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [feedStats, setFeedStats] = useState<VideoFeedStats | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Map<string, VideoFeedbackEntry>>(new Map());
  const [library, setLibrary] = useState<Map<string, VideoLibraryEntry>>(new Map());

  // Load feedback and library from localStorage on mount
  useEffect(() => {
    setFeedbackMap(loadFeedback());
    const lib = pruneLibrary(loadLibrary());
    setLibrary(lib);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNoKey(false);
    setQuotaExceeded(false);
    setQuotaMessage(null);
    try {
      const res = await fetch("/api/youtube-gaming");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error?.includes("not configured")) {
        setNoKey(true);
        setVideos([]);
      } else if (json.error === "youtube_quota_exceeded") {
        setQuotaExceeded(true);
        setQuotaMessage(json.message ?? "YouTube API quota exceeded. Try again tomorrow.");
        setVideos([]);
      } else {
        const freshVideos: ScoredYouTubeVideo[] = json.videos ?? [];
        setVideos(freshVideos);
        setFetchedAt(json.fetchedAt ?? Date.now());
        setFeedStats(json.feedStats ?? null);
        // Merge fresh videos into library
        setLibrary((prev) => {
          const updated = mergeIntoLibrary(prev, freshVideos);
          saveLibrary(updated);
          return updated;
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load videos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) fetchData();
  }, [enabled, fetchData]);

  // Channel-level feedback aggregation for scoring boost
  const channelFeedbackMap = useMemo(() => {
    const m = new Map<string, "relevant" | "not_relevant">();
    for (const entry of feedbackMap.values()) {
      if (!m.has(entry.channelId)) m.set(entry.channelId, entry.action);
    }
    return m;
  }, [feedbackMap]);

  const getAdjustedScore = useCallback(
    (video: ScoredYouTubeVideo): number => {
      let score = video.relevanceScore;
      const videoFb = feedbackMap.get(video.id);
      const channelFb = channelFeedbackMap.get(video.channelId);
      if (videoFb?.action === "relevant") score += 15;
      if (videoFb?.action === "not_relevant") score -= 80;
      if (channelFb === "relevant") score += 15;
      if (channelFb === "not_relevant") score -= 80;
      return Math.max(0, Math.min(100, score));
    },
    [feedbackMap, channelFeedbackMap]
  );

  // adjustedVideos: fresh API videos with score adjustments
  const adjustedVideos = useMemo<AdjustedYouTubeVideo[]>(
    () =>
      videos.map((v) => ({
        ...v,
        adjustedScore: getAdjustedScore(v),
        userFeedback: feedbackMap.get(v.id)?.action,
      })),
    [videos, getAdjustedScore, feedbackMap]
  );

  // Get videos for a specific category — uses library for legacy categories
  const getVideosForCategory = useCallback(
    (category: VideoFilterChip): AdjustedYouTubeVideo[] => {
      const isLegacy = LEGACY_CATEGORIES.includes(category);

      if (isLegacy) {
        // For legacy categories: library videos + fresh, merged and deduped
        const libraryVideos = getLibraryForCategory(library, category);
        const freshForCategory = adjustedVideos.filter((v) => v.filterCategories.includes(category));

        // Build a merged deduped set
        const seen = new Set<string>();
        const merged: AdjustedYouTubeVideo[] = [];

        for (const v of freshForCategory) {
          seen.add(v.id);
          merged.push(v);
        }
        for (const entry of libraryVideos) {
          if (!seen.has(entry.id)) {
            seen.add(entry.id);
            merged.push({
              ...entry,
              adjustedScore: getAdjustedScore(entry),
              userFeedback: feedbackMap.get(entry.id)?.action,
            });
          }
        }
        return merged.sort((a, b) => b.adjustedScore - a.adjustedScore);
      }

      // For active categories: just fresh API videos
      return adjustedVideos.filter((v) => v.filterCategories.includes(category));
    },
    [adjustedVideos, library, getAdjustedScore, feedbackMap]
  );

  const markRelevant = useCallback((video: ScoredYouTubeVideo) => {
    setFeedbackMap((prev) => {
      const next = new Map(prev);
      next.set(video.id, {
        videoId: video.id,
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        videoTitle: video.title,
        action: "relevant",
        timestamp: Date.now(),
      });
      saveFeedback(next);
      return next;
    });
  }, []);

  const markNotRelevant = useCallback((video: ScoredYouTubeVideo, reason?: string) => {
    setFeedbackMap((prev) => {
      const next = new Map(prev);
      next.set(video.id, {
        videoId: video.id,
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        videoTitle: video.title,
        action: "not_relevant",
        reason,
        timestamp: Date.now(),
      });
      saveFeedback(next);
      return next;
    });
  }, []);

  return {
    adjustedVideos,
    loading,
    error,
    noKey,
    quotaExceeded,
    quotaMessage,
    fetchedAt,
    feedStats,
    refresh: fetchData,
    feedbackMap,
    markRelevant,
    markNotRelevant,
    getVideosForCategory,
    librarySize: library.size,
  };
}

