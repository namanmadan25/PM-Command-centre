import { NextRequest, NextResponse } from "next/server";
import type { RSSSourceDef } from "@/lib/rss-feed";
import { fetchFeed } from "@/lib/rss-feed";

// No caching — custom sources are user-specific and dynamic
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sources: RSSSourceDef[] = body.sources ?? [];
    if (!sources.length) return NextResponse.json({ articles: [] });

    const results = await Promise.allSettled(
      sources.filter((s) => s.enabled !== false).map(fetchFeed)
    );

    const seen = new Set<string>();
    const articles = results
      .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      .filter((a) => {
        if (seen.has(a.id)) return false;
        seen.add(a.id);
        return true;
      })
      .sort((a, b) => b.pubDate - a.pubDate);

    return NextResponse.json({ articles });
  } catch {
    return NextResponse.json({ articles: [] });
  }
}
