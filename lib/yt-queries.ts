import type { VideoFilterChip } from "./yt-types";

export interface CategoryQuery {
  query: string;
  primaryCategory: VideoFilterChip;
  order: "relevance" | "viewCount" | "date";
  maxResults: number;
}

/**
 * TIER 1 — Core queries: 8 × 100 units = 800 units per refresh
 * Covers the 5 ACTIVE categories aggressively + key legacy categories.
 * Cache 4hr: ~6 calls/day = ~4800 units (well under 10k/day).
 */
export const CATEGORY_QUERIES: CategoryQuery[] = [
  // ── Game Announcements (was New Releases) — 2 queries ────────────────
  {
    query: "official game reveal trailer announcement showcase PS5 Xbox Nintendo 2025 2026",
    primaryCategory: "game_announcements",
    order: "viewCount",
    maxResults: 25,
  },
  {
    query: "new game announcement trailer State of Play Nintendo Direct game awards 2025 2026",
    primaryCategory: "game_announcements",
    order: "date",
    maxResults: 20,
  },

  // ── Deep Dives — 2 queries ────────────────────────────────────────────
  {
    query: "game development documentary postmortem making of GDC Noclip behind scenes game history",
    primaryCategory: "deep_dives",
    order: "relevance",
    maxResults: 25,
  },
  {
    query: "game design deep dive analysis how video game was made rise fall game documentary",
    primaryCategory: "deep_dives",
    order: "relevance",
    maxResults: 20,
  },

  // ── Game Design — 2 queries ───────────────────────────────────────────
  {
    query: "game design mechanics systems analysis level design breakdown GMTK 2024 2025",
    primaryCategory: "game_design",
    order: "relevance",
    maxResults: 25,
  },
  {
    query: "game design UX progression difficulty onboarding game feel core loop meta design",
    primaryCategory: "game_design",
    order: "viewCount",
    maxResults: 20,
  },

  // ── Live Ops — 3 queries (active, fresh content priority) ────────────
  {
    query: "Clash of Clans Clash Royale Fortnite Genshin Impact PUBG Mobile major update season 2025",
    primaryCategory: "live_ops",
    order: "date",
    maxResults: 25,
  },
  {
    query: "mobile game major update battle pass collaboration crossover event season roadmap 2025",
    primaryCategory: "live_ops",
    order: "date",
    maxResults: 20,
  },
  {
    query: "Brawl Stars Royal Match Roblox Apex Legends Call of Duty Mobile update event 2025",
    primaryCategory: "live_ops",
    order: "date",
    maxResults: 20,
  },

  // ── Industry News — 2 queries (active) ───────────────────────────────
  {
    query: "gaming industry news layoffs acquisition studio closure publisher strategy 2025",
    primaryCategory: "industry_news",
    order: "date",
    maxResults: 20,
  },
  {
    query: "video game industry analysis earnings market performance EA Microsoft Nintendo Sony 2025",
    primaryCategory: "industry_news",
    order: "viewCount",
    maxResults: 20,
  },

  // ── Mobile Gaming — 1 query (legacy) ─────────────────────────────────
  {
    query: "mobile games market analysis F2P monetization top grossing live service 2025",
    primaryCategory: "mobile_gaming",
    order: "viewCount",
    maxResults: 20,
  },

  // ── Business / Strategy — 1 query (legacy) ───────────────────────────
  {
    query: "gaming industry analysis publisher strategy acquisition Naavik Deconstructor GameDiscoverCo",
    primaryCategory: "business",
    order: "relevance",
    maxResults: 20,
  },

  // ── Tech / Graphics — 1 query (legacy) ───────────────────────────────
  {
    query: "Digital Foundry game graphics DLSS ray tracing rendering performance analysis tech breakdown",
    primaryCategory: "tech",
    order: "viewCount",
    maxResults: 20,
  },
];

/**
 * TIER 2 — Extended queries: run only when TIER 1 produces < 60 unique videos.
 * 7 × 100 = 700 additional units when triggered.
 */
export const EXTENDED_QUERIES: CategoryQuery[] = [
  {
    query: "GMTK game design masterclass analysis 2024 2025",
    primaryCategory: "game_design",
    order: "viewCount",
    maxResults: 20,
  },
  {
    query: "mobile game revenue user acquisition ARPDAU retention live ops Naavik 2025",
    primaryCategory: "mobile_gaming",
    order: "relevance",
    maxResults: 20,
  },
  {
    query: "video game business analysis market report gaming company strategy 2025",
    primaryCategory: "business",
    order: "relevance",
    maxResults: 20,
  },
  {
    query: "game monetization strategy free to play economy design battle pass IAP analysis",
    primaryCategory: "monetization",
    order: "relevance",
    maxResults: 20,
  },
  {
    query: "game graphics comparison frame rate analysis resolution rendering Unreal Engine 5",
    primaryCategory: "tech",
    order: "viewCount",
    maxResults: 20,
  },
  {
    query: "game design documentary retrospective long form video game history analysis",
    primaryCategory: "deep_dives",
    order: "viewCount",
    maxResults: 20,
  },
  {
    query: "mobile game launch analysis new mobile game release iOS Android 2025",
    primaryCategory: "game_announcements",
    order: "date",
    maxResults: 20,
  },
];

/**
 * BACKFILL queries: run per-category when that filter has fewer than 12 videos.
 */
export const BACKFILL_QUERIES: Partial<Record<VideoFilterChip, CategoryQuery[]>> = {
  game_design: [
    { query: "video game design lessons tutorial breakdown 2024 2025", primaryCategory: "game_design", order: "viewCount", maxResults: 20 },
  ],
  mobile_gaming: [
    { query: "top mobile games 2025 analysis iOS Android free to play market", primaryCategory: "mobile_gaming", order: "viewCount", maxResults: 20 },
  ],
  live_ops: [
    { query: "Roblox Minecraft Honkai Star Rail Pokémon GO anniversary event update 2025", primaryCategory: "live_ops", order: "date", maxResults: 20 },
  ],
  tech: [
    { query: "Unreal Engine 5 Nanite Lumen game technology showcase 2025", primaryCategory: "tech", order: "viewCount", maxResults: 20 },
  ],
  deep_dives: [
    { query: "video game history documentary retrospective long form analysis postmortem", primaryCategory: "deep_dives", order: "viewCount", maxResults: 20 },
  ],
  game_announcements: [
    { query: "game reveal 2025 2026 new IP sequel remaster launch trailer official", primaryCategory: "game_announcements", order: "viewCount", maxResults: 20 },
  ],
  industry_news: [
    { query: "gaming industry trends 2025 mobile PC console market analysis insights", primaryCategory: "industry_news", order: "relevance", maxResults: 20 },
  ],
  monetization: [
    { query: "game economy design free to play monetization analysis gacha system", primaryCategory: "monetization", order: "relevance", maxResults: 20 },
  ],
  business: [
    { query: "gaming company strategy M&A platform performance game market analysis 2025", primaryCategory: "business", order: "relevance", maxResults: 20 },
  ],
};
