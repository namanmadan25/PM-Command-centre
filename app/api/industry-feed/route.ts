import { NextResponse } from "next/server";
import { ALL_RSS_SOURCES, SUGGESTED_SOURCES, fetchFeed } from "@/lib/rss-feed";
import type { Article } from "@/lib/rss-feed";
export type { SourceCategory, SourceFormat, RSSSourceDef, Article } from "@/lib/rss-feed";

export const revalidate = 1800;

export async function GET() {
  const activeSources = ALL_RSS_SOURCES.filter((s) => s.enabled);
  const results = await Promise.allSettled(activeSources.map(fetchFeed));

  const seen = new Set<string>();
  const articles = results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((a) => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    })
    .sort((a, b) => b.pubDate - a.pubDate);

  const sourcesWithData = results.filter(
    (r) => r.status === "fulfilled" && (r.value as Article[]).length > 0
  ).length;

  return NextResponse.json({
    articles,
    sources: ALL_RSS_SOURCES,
    suggestedSources: SUGGESTED_SOURCES,
    totalSources: activeSources.length,
    sourcesWithData,
    fetchedAt: Date.now(),
  });
}
