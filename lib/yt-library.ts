"use client";

import type { ScoredYouTubeVideo, VideoLibraryEntry, VideoFilterChip } from "./yt-types";

const LS_KEY = "yt_video_library_v2";

// ── Load full library from localStorage ──────────────────────────────────
export function loadLibrary(): Map<string, VideoLibraryEntry> {
  if (typeof window === "undefined") return new Map();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return new Map();
    const arr: VideoLibraryEntry[] = JSON.parse(raw);
    return new Map(arr.map((e) => [e.id, e]));
  } catch {
    return new Map();
  }
}

// ── Save library to localStorage ─────────────────────────────────────────
export function saveLibrary(library: Map<string, VideoLibraryEntry>): void {
  if (typeof window === "undefined") return;
  try {
    const arr = Array.from(library.values());
    // Keep only last 500 videos to prevent unbounded growth
    const sorted = arr.sort((a, b) => b.lastSeenAt - a.lastSeenAt).slice(0, 500);
    localStorage.setItem(LS_KEY, JSON.stringify(sorted));
  } catch { /* ignore */ }
}

// ── Merge fresh API videos into library ──────────────────────────────────
// New videos are added; existing videos are updated with latest data
export function mergeIntoLibrary(
  library: Map<string, VideoLibraryEntry>,
  freshVideos: ScoredYouTubeVideo[]
): Map<string, VideoLibraryEntry> {
  const now = Date.now();
  const updated = new Map(library);

  for (const video of freshVideos) {
    const existing = updated.get(video.id);
    if (existing) {
      // Update existing entry with latest data, preserve firstSeenAt & feedback
      updated.set(video.id, {
        ...video,
        firstSeenAt: existing.firstSeenAt,
        lastSeenAt: now,
        userFeedback: existing.userFeedback,
      });
    } else {
      updated.set(video.id, {
        ...video,
        firstSeenAt: now,
        lastSeenAt: now,
      });
    }
  }

  return updated;
}

// ── Get videos for a specific category from library ──────────────────────
// For legacy categories: returns library videos sorted by score then recency
export function getLibraryForCategory(
  library: Map<string, VideoLibraryEntry>,
  category: VideoFilterChip,
  minScore = 45
): VideoLibraryEntry[] {
  return Array.from(library.values())
    .filter((v) => {
      if (v.userFeedback === "not_relevant") return false;
      if (!v.filterCategories.includes(category)) return false;
      return v.relevanceScore >= minScore;
    })
    .sort((a, b) => {
      // Sort by score desc, then recency desc
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
      return b.lastSeenAt - a.lastSeenAt;
    });
}

// ── Get main feed videos from library ────────────────────────────────────
export function getMainFeedFromLibrary(
  library: Map<string, VideoLibraryEntry>,
  minScore = 60
): VideoLibraryEntry[] {
  return Array.from(library.values())
    .filter((v) => {
      if (v.userFeedback === "not_relevant") return false;
      return v.feedPlacement === "main" && v.relevanceScore >= minScore;
    })
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}

// ── Prune old hidden/low-quality entries ─────────────────────────────────
export function pruneLibrary(
  library: Map<string, VideoLibraryEntry>,
  maxAgeMs = 90 * 24 * 60 * 60 * 1000 // 90 days
): Map<string, VideoLibraryEntry> {
  const cutoff = Date.now() - maxAgeMs;
  const pruned = new Map(library);
  for (const [id, entry] of pruned.entries()) {
    if (entry.lastSeenAt < cutoff && entry.feedPlacement === "hidden") {
      pruned.delete(id);
    }
  }
  return pruned;
}
