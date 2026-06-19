import { NextRequest, NextResponse } from "next/server";
import { getServerSettings } from "@/lib/serverSettings";

const TOKEN = process.env.SENSOR_TOWER_API_TOKEN;
const BASE  = "https://api.sensortower.com/v1";

// ── Types ─────────────────────────────────────────────────────────────────────
export interface STReview {
  id:        string;
  platform:  "ios" | "android";
  date:      string;        // ISO date
  rating:    number;        // 1-5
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

export interface STReviewsResponse {
  reviews:      STReview[];
  stats:        STReviewStats;
  fetchedAt:    string;
  cached:       boolean;
  fetchErrors?: string[];
}

// ── Cache ─────────────────────────────────────────────────────────────────────
let cache: { data: STReviewsResponse; ts: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// ── App IDs (defaults — overridden by settings.json at runtime) ───────────────
const PVZ2_IOS_DEFAULT     = "597986893";
const PVZ2_ANDROID_DEFAULT = "com.ea.game.pvz2_row";

// ── Helpers ───────────────────────────────────────────────────────────────────
type RawReview = {
  id?:               string;
  date?:             string;
  rating?:           number;
  country?:          string;
  username?:         string;
  title?:            string | null;
  version?:          string;
  tags?:             string[];
  content?:          string;
  sentiment?:        string;
  detected_language?: string;
  app_id?:           string | number;
};

async function fetchReviews(platform: "ios" | "android", appId: string, limit = 500): Promise<{ rows: STReview[]; error?: string }> {
  const url = `${BASE}/${platform}/review/get_reviews?app_id=${appId}&limit=${limit}&auth_token=${TOKEN}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "PvZ2-PM-CC/1.0" },
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { rows: [], error: `${platform} HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    const raw: unknown = await res.json();

    // ST wraps reviews in { feedback: [...] }
    let rowsRaw: RawReview[] = [];
    if (Array.isArray(raw)) {
      rowsRaw = raw as RawReview[];
    } else if (raw && typeof raw === "object") {
      const obj = raw as Record<string, unknown>;
      if (Array.isArray(obj.feedback))      rowsRaw = obj.feedback as RawReview[];
      else if (Array.isArray(obj.reviews))  rowsRaw = obj.reviews  as RawReview[];
      else if (Array.isArray(obj.data))     rowsRaw = obj.data     as RawReview[];
      else if (Array.isArray(obj.results))  rowsRaw = obj.results  as RawReview[];
    }

    const rows = rowsRaw.map((r, i): STReview => ({
      id:        String(r.id ?? `${platform}-${appId}-${i}`),
      platform,
      date:      (r.date ?? new Date().toISOString()).slice(0, 10),
      rating:    Math.max(1, Math.min(5, Number(r.rating) || 3)),
      country:   r.country ?? "US",
      username:  r.username ?? "Anonymous",
      title:     r.title ?? null,
      version:   r.version ?? "",
      tags:      Array.isArray(r.tags) ? r.tags : [],
      content:   r.content ?? "",
      sentiment: (r.sentiment === "happy" || r.sentiment === "unhappy") ? r.sentiment : "neutral",
      language:  r.detected_language ?? "en",
    }));
    return { rows };
  } catch (e) {
    return { rows: [], error: String(e) };
  }
}

function buildStats(reviews: STReview[]): STReviewStats {
  const stats: STReviewStats = {
    total:            reviews.length,
    happy:            0,
    unhappy:          0,
    neutral:          0,
    tagBreakdown:     {},
    countryBreakdown: {},
    ratingBreakdown:  { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    avgRating:        0,
  };

  let ratingSum = 0;
  for (const r of reviews) {
    stats[r.sentiment]++;
    ratingSum += r.rating;
    stats.ratingBreakdown[r.rating] = (stats.ratingBreakdown[r.rating] ?? 0) + 1;
    stats.countryBreakdown[r.country] = (stats.countryBreakdown[r.country] ?? 0) + 1;
    for (const tag of r.tags) {
      stats.tagBreakdown[tag] = (stats.tagBreakdown[tag] ?? 0) + 1;
    }
  }
  stats.avgRating = reviews.length > 0 ? Math.round((ratingSum / reviews.length) * 10) / 10 : 0;
  return stats;
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function GET(_req: NextRequest) {
  if (!TOKEN) {
    return NextResponse.json({ error: "SENSOR_TOWER_API_TOKEN not set" }, { status: 500 });
  }

  if (cache && Date.now() - cache.ts < CACHE_TTL) {
    return NextResponse.json({ ...cache.data, cached: true });
  }

  const { gameSettings } = await getServerSettings();
  const PVZ2_IOS     = gameSettings.gameIosId     || PVZ2_IOS_DEFAULT;
  const PVZ2_ANDROID = gameSettings.gameAndroidId || PVZ2_ANDROID_DEFAULT;

  const [iosResult, androidResult] = await Promise.all([
    fetchReviews("ios",     PVZ2_IOS,     500),
    fetchReviews("android", PVZ2_ANDROID, 500),
  ]);

  const fetchErrors = [iosResult.error, androidResult.error].filter(Boolean);

  // If both failed, return error with diagnostic info
  if (iosResult.rows.length === 0 && androidResult.rows.length === 0 && fetchErrors.length > 0) {
    return NextResponse.json(
      { error: "ST reviews fetch failed", details: fetchErrors },
      { status: 502 },
    );
  }

  const reviews = [...iosResult.rows, ...androidResult.rows]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const data: STReviewsResponse = {
    reviews,
    stats:       buildStats(reviews),
    fetchedAt:   new Date().toISOString(),
    cached:      false,
    fetchErrors: fetchErrors.length > 0 ? fetchErrors as string[] : undefined,
  };

  cache = { data, ts: Date.now() };
  return NextResponse.json(data);
}
