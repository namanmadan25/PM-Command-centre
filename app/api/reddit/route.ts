import { NextRequest, NextResponse } from "next/server";
import { getServerSettings } from "@/lib/serverSettings";

const USER_AGENT = "PvZ2-PM-CC:v1.0 (by /u/pvz2_pm_bot)";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let cache: { data: RedditAPIPost[]; fetchedAt: number } | null = null;

export interface RedditAPIPost {
  id: string;
  title: string;
  author: string;
  score: number;
  num_comments: number;
  url: string;
  created_utc: number;
  link_flair_text: string | null;
  selftext: string;
  upvote_ratio: number;
}

// Parse Reddit Atom/RSS feed (works without OAuth — just needs proper User-Agent)
function parseAtomFeed(xml: string): RedditAPIPost[] {
  const posts: RedditAPIPost[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const entry = match[1];
    const title = entry.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
    const author = entry.match(/<name>\/?u?\/(.*?)<\/name>/)?.[1] ?? "unknown";
    const link = entry.match(/<link href="([^"]*?)"/)?.[1] ?? "#";
    const id = entry.match(/<id>(.*?)<\/id>/)?.[1]?.split("/").pop() ?? Math.random().toString(36).slice(2);
    const updated = entry.match(/<updated>(.*?)<\/updated>/)?.[1];
    const content = entry.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] ?? "";

    // Decode HTML entities in title
    const decodedTitle = title
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");

    // Strip HTML tags from content for selftext
    const selftext = content
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .slice(0, 500);

    posts.push({
      id,
      title: decodedTitle,
      author,
      score: 0, // RSS doesn't include scores — client can sort by date instead
      num_comments: 0,
      url: link,
      created_utc: updated ? Math.floor(new Date(updated).getTime() / 1000) : Math.floor(Date.now() / 1000),
      link_flair_text: null,
      selftext,
      upvote_ratio: 1,
    });
  }
  return posts;
}

async function fetchRSS(subreddit: string, sort: string, limit: number): Promise<RedditAPIPost[]> {
  const url = `https://www.reddit.com/r/${subreddit}/${sort}.rss?limit=${limit}`;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`Reddit RSS ${sort}: HTTP ${res.status}`);
  const xml = await res.text();
  return parseAtomFeed(xml);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "25"), 100);

  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({ posts: cache.data, cached: true, fetchedAt: cache.fetchedAt });
  }

  const { gameSettings } = await getServerSettings();
  const subreddit = gameSettings.subreddit || "PlantsVSZombies";

  try {
    const [hot, fresh, top] = await Promise.all([
      fetchRSS(subreddit, "hot", limit),
      fetchRSS(subreddit, "new", 25),
      fetchRSS(subreddit, "top", 25),
    ]);

    const seen = new Set<string>();
    const merged: RedditAPIPost[] = [];
    for (const p of [...hot, ...fresh, ...top]) {
      if (!seen.has(p.id)) { seen.add(p.id); merged.push(p); }
    }

    cache = { data: merged, fetchedAt: now };
    const res = NextResponse.json({ posts: merged, cached: false, fetchedAt: now });
    res.headers.set("Cache-Control", "private, max-age=300");
    return res;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (cache) {
      return NextResponse.json({ posts: cache.data, cached: true, stale: true, error: msg, fetchedAt: cache.fetchedAt });
    }
    return NextResponse.json({ posts: [], error: msg }, { status: 502 });
  }
}
