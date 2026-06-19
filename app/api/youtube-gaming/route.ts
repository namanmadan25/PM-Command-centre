import { NextResponse } from "next/server";
import type { ScoredYouTubeVideo, VideoFeedStats } from "@/lib/yt-types";
import { CATEGORY_QUERIES, EXTENDED_QUERIES } from "@/lib/yt-queries";
import { classifyChannel } from "@/lib/yt-trusted-channels";
import { isHardBlocked, getSoftPenalty } from "@/lib/yt-blocked-keywords";
import { tagVideo, getFilterCategories } from "@/lib/yt-tag";
import { scoreVideo } from "@/lib/yt-score";

// Cache for 4 hours — 8 queries × 100 units = 800 units; 6 calls/day = ~4800 units/day
export const revalidate = 14400;

export type { ScoredYouTubeVideo };

// Server-side floor: drop clearly hopeless videos only
const SERVER_FLOOR = 15;

// 180-day window for fresh content
const PUBLISHED_AFTER_DAYS = 180;

interface RawVideo {
  id: string;
  title: string;
  channelTitle: string;
  channelId: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: number;
  primaryCategory: ScoredYouTubeVideo["filterCategories"][number];
}

async function runQuery(
  apiKey: string,
  query: string,
  primaryCategory: RawVideo["primaryCategory"],
  order: string,
  maxResults: number,
  publishedAfter: string
): Promise<{ results: RawVideo[]; quotaExceeded: boolean }> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("q", query);
  url.searchParams.set("type", "video");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("order", order);
  url.searchParams.set("maxResults", String(maxResults));
  url.searchParams.set("relevanceLanguage", "en");
  url.searchParams.set("regionCode", "US");
  url.searchParams.set("safeSearch", "strict");
  url.searchParams.set("publishedAfter", publishedAfter);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), {
    next: { revalidate: 14400 },
    signal: AbortSignal.timeout(9000),
  });

  if (!res.ok) {
    if (res.status === 403 || res.status === 429) {
      try {
        const err = await res.json();
        const reason = err?.error?.errors?.[0]?.reason ?? "";
        if (reason === "quotaExceeded" || reason === "dailyLimitExceeded") {
          return { results: [], quotaExceeded: true };
        }
      } catch { /* ignore */ }
    }
    return { results: [], quotaExceeded: false };
  }

  const data = await res.json();
  if (data.error?.errors?.[0]?.reason === "quotaExceeded") {
    return { results: [], quotaExceeded: true };
  }

  const results: RawVideo[] = [];
  for (const item of data.items ?? []) {
    const vid = item.id?.videoId;
    if (!vid) continue;
    const snippet = item.snippet ?? {};
    const title: string = snippet.title ?? "";
    const desc: string = snippet.description ?? "";
    results.push({
      id: vid,
      title,
      channelTitle: snippet.channelTitle ?? "",
      channelId: snippet.channelId ?? "",
      description: desc.substring(0, 500),
      thumbnailUrl:
        snippet.thumbnails?.high?.url ??
        snippet.thumbnails?.medium?.url ??
        snippet.thumbnails?.default?.url ?? "",
      publishedAt: snippet.publishedAt ? new Date(snippet.publishedAt).getTime() : Date.now(),
      primaryCategory,
    });
  }
  return { results, quotaExceeded: false };
}

export async function GET() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "YOUTUBE_API_KEY not configured", videos: [] }, { status: 200 });
  }

  const publishedAfter = new Date(
    Date.now() - PUBLISHED_AFTER_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  // ─── Step 1: Run TIER 1 queries in parallel ───────────────────────────────
  const allRaw: RawVideo[] = [];
  let quotaExceeded = false;

  await Promise.allSettled(
    CATEGORY_QUERIES.map(async ({ query, primaryCategory, order, maxResults }) => {
      try {
        const { results, quotaExceeded: qe } = await runQuery(apiKey, query, primaryCategory, order, maxResults, publishedAfter);
        if (qe) quotaExceeded = true;
        allRaw.push(...results);
      } catch { /* skip failed queries */ }
    })
  );

  // Quota exhausted — return early with helpful message
  if (quotaExceeded && allRaw.length === 0) {
    return NextResponse.json({
      error: "youtube_quota_exceeded",
      videos: [],
      feedStats: null,
      fetchedAt: Date.now(),
      message: "YouTube API daily quota exceeded. Quota resets at midnight Pacific Time (PT). Try again tomorrow or wait a few hours.",
    }, { status: 200 });
  }

  // ─── Step 1b: If TIER 1 gave fewer than 60 unique results, run TIER 2 ──────
  const tier1Unique = new Set(allRaw.map((v) => v.id)).size;
  if (tier1Unique < 60 && !quotaExceeded) {
    await Promise.allSettled(
      EXTENDED_QUERIES.map(async ({ query, primaryCategory, order, maxResults }) => {
        try {
          const { results, quotaExceeded: qe } = await runQuery(apiKey, query, primaryCategory, order, maxResults, publishedAfter);
          if (qe) quotaExceeded = true;
          allRaw.push(...results);
        } catch { /* skip */ }
      })
    );
  }

  const totalFetched = allRaw.length;

  // ─── Step 2: Dedupe by videoId ────────────────────────────────────────────
  const videoMap = new Map<string, RawVideo>();
  for (const v of allRaw) {
    if (!videoMap.has(v.id)) videoMap.set(v.id, v);
  }
  const afterDedupe = videoMap.size;

  // ─── Step 3: Hard-block filter ────────────────────────────────────────────
  const rejectionReasonCounts = new Map<string, number>();
  const passedHardBlock = new Map<string, RawVideo>();

  for (const [id, v] of videoMap.entries()) {
    const { blocked, reason } = isHardBlocked(v.title, v.description, v.channelTitle);
    if (blocked) {
      rejectionReasonCounts.set(reason, (rejectionReasonCounts.get(reason) ?? 0) + 1);
      continue;
    }
    passedHardBlock.set(id, v);
  }
  const afterHardBlock = passedHardBlock.size;

  // ─── Step 4: Fetch view counts in batches of 50 ──────────────────────────
  const allIds = Array.from(passedHardBlock.keys());
  const viewCountMap = new Map<string, number>();

  const statsBatches: Promise<void>[] = [];
  for (let i = 0; i < allIds.length; i += 50) {
    const batch = allIds.slice(i, i + 50);
    statsBatches.push(
      (async () => {
        try {
          const statsRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${batch.join(",")}&key=${apiKey}`,
            { next: { revalidate: 14400 }, signal: AbortSignal.timeout(6000) }
          );
          if (statsRes.ok) {
            const statsData = await statsRes.json();
            for (const item of statsData.items ?? []) {
              viewCountMap.set(item.id, Number(item.statistics?.viewCount ?? 0));
            }
          }
        } catch { /* stats optional */ }
      })()
    );
  }
  await Promise.allSettled(statsBatches);

  // ─── Step 5: Tag → Classify → Score → Assign feedPlacement ──────────────
  const videos: ScoredYouTubeVideo[] = [];
  let scoredBelowFloor = 0;
  let mainFeedCount = 0;
  let categoryHistoryCount = 0;

  for (const [id, v] of passedHardBlock.entries()) {
    const vc = viewCountMap.get(id) ?? 0;

    const tags = tagVideo(v.title, v.description, v.channelTitle);
    const { level, categories: channelCats, isTrusted } = classifyChannel(v.channelTitle);
    const softPenalty = getSoftPenalty(v.title);

    const { score, reason, feedPlacement } = scoreVideo({
      title: v.title,
      description: v.description,
      channelTitle: v.channelTitle,
      trustLevel: level,
      isTrusted,
      viewCount: vc,
      publishedAt: v.publishedAt,
      softPenalty,
      primaryCategory: v.primaryCategory,
    });

    if (score < SERVER_FLOOR) {
      scoredBelowFloor++;
      const floorReason = `Score below floor (${score} < ${SERVER_FLOOR})`;
      rejectionReasonCounts.set(floorReason, (rejectionReasonCounts.get(floorReason) ?? 0) + 1);
      continue;
    }

    const filterCategories = getFilterCategories(tags, v.primaryCategory);
    for (const cat of channelCats) filterCategories.push(cat);
    const uniqueFilterCats = Array.from(new Set(filterCategories));

    if (feedPlacement === "main") mainFeedCount++;
    else if (feedPlacement === "category-history") categoryHistoryCount++;

    videos.push({
      id,
      title: v.title,
      channelTitle: v.channelTitle,
      channelId: v.channelId,
      description: v.description,
      thumbnailUrl: v.thumbnailUrl,
      publishedAt: v.publishedAt,
      viewCount: String(vc),
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`,
      tags,
      filterCategories: uniqueFilterCats,
      relevanceScore: score,
      isTrustedSource: isTrusted,
      trustLevel: level,
      scoreReason: reason,
      feedPlacement,
    });
  }

  const afterScoreFloor = videos.length;

  // Sort: primary trusted first, then by score
  videos.sort((a, b) => {
    if (a.trustLevel === "primary" && b.trustLevel !== "primary") return -1;
    if (b.trustLevel === "primary" && a.trustLevel !== "primary") return 1;
    return b.relevanceScore - a.relevanceScore;
  });

  const topRejectionReasons = Array.from(rejectionReasonCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([reason, count]) => ({ reason, count }));

  const feedStats: VideoFeedStats = {
    totalFetched,
    afterDedupe,
    afterHardBlock,
    afterScoreFloor,
    trustedChannelsFound: videos.filter((v) => v.isTrustedSource).length,
    totalRejected: totalFetched - afterScoreFloor,
    hardBlockedCount: afterDedupe - afterHardBlock,
    scoredBelowFloor,
    usedExtendedQueries: tier1Unique < 60,
    mainFeedCount,
    categoryHistoryCount,
    topRejectionReasons,
  };

  return NextResponse.json({ videos, feedStats, fetchedAt: Date.now() });
}

