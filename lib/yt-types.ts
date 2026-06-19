// ── VideoTag: human-readable multi-tag system ─────────────────────────────
export type VideoTag =
  | "Game Design"
  | "Mobile Gaming"
  | "Business / Strategy"
  | "Live Ops"
  | "Monetization"
  | "New Releases"
  | "Deep Dives"
  | "Tech / Graphics"
  | "Industry News"
  | "Game Economy"
  | "UA / Marketing"
  | "Player Behavior"
  | "Production"
  | "Game Announcements";

// ── VideoFilterChip: UI filter tab keys ──────────────────────────────────
export type VideoFilterChip =
  | "main_feed"
  | "game_announcements"
  | "deep_dives"
  | "game_design"
  | "mobile_gaming"
  | "business"
  | "live_ops"
  | "monetization"
  | "tech"
  | "industry_news";

// ── Active vs Legacy categories ──────────────────────────────────────────
// Active: fetch fresh aggressively, prioritize new content
// Legacy: preserve old quality videos, only add if high quality new
export const ACTIVE_CATEGORIES: VideoFilterChip[] = [
  "game_announcements", "deep_dives", "game_design", "live_ops", "industry_news",
];
export const LEGACY_CATEGORIES: VideoFilterChip[] = [
  "mobile_gaming", "business", "monetization", "tech",
];

export type TrustLevel = "primary" | "secondary" | "unknown";

// ── Where a video is placed in the feed ───────────────────────────────────
// main: curated homepage, shown in Main Feed
// category-history: useful but not main-feed quality; shown in category tabs only
// hidden: rejected, not shown
export type FeedPlacement = "main" | "category-history" | "hidden";

export interface ScoredYouTubeVideo {
  id: string;
  title: string;
  channelTitle: string;
  channelId: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: number;
  viewCount: string;
  embedUrl: string;
  tags: VideoTag[];
  filterCategories: VideoFilterChip[];
  relevanceScore: number;
  isTrustedSource: boolean;
  trustLevel: TrustLevel;
  scoreReason: string;
  feedPlacement: FeedPlacement;
}

export interface VideoFeedStats {
  totalFetched: number;
  afterDedupe: number;
  afterHardBlock: number;
  afterScoreFloor: number;
  trustedChannelsFound: number;
  totalRejected: number;
  hardBlockedCount: number;
  scoredBelowFloor: number;
  usedExtendedQueries: boolean;
  mainFeedCount: number;
  categoryHistoryCount: number;
  topRejectionReasons: { reason: string; count: number }[];
}

// ── Video Library entry (stored in localStorage) ─────────────────────────
export interface VideoLibraryEntry extends ScoredYouTubeVideo {
  firstSeenAt: number;
  lastSeenAt: number;
  userFeedback?: "relevant" | "not_relevant";
}
