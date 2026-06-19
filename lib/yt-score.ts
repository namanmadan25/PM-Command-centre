import type { VideoFilterChip, TrustLevel, FeedPlacement } from "./yt-types";

// ── Strong gaming PM signal keywords ─────────────────────────────────────
const STRONG_GAMING_TITLE_KEYWORDS = [
  "game design", "game mechanics", "game economy", "live ops", "monetization",
  "retention", "mobile game", "mobile gaming", "game development", "game production",
  "postmortem", "f2p", "free to play", "user acquisition", "ltv", "arpdau",
  "game launch", "game analytics", "game performance", "player behavior",
  "game industry", "gaming industry", "level design", "game ux", "game ui",
  "game balance", "season update", "battle pass", "gaming market", "game strategy",
  "tech breakdown", "game graphics", "progression system",
  "core loop", "meta game", "reward system", "live service", "games as a service",
  "devlog", "making of game", "game documentary", "game analysis",
  "launch analysis", "game trailer", "game reveal", "digital foundry",
  "ray tracing", "dlss", "graphics analysis", "game engine",
  "indie game", "aaa game", "game update", "patch notes",
  "expansion", "dlc", "game collab", "crossover event", "gaming news",
  "game announcement", "reveal trailer", "nintendo direct", "state of play",
  "game awards", "showcase", "layoffs", "acquisition", "studio",
];

// ── Gaming franchise / company keywords ──────────────────────────────────
const GAMING_COMPANY_KEYWORDS = [
  "clash of clans", "clash royale", "fortnite", "genshin impact", "pubg",
  "call of duty", "roblox", "minecraft", "apex legends", "the sims",
  "pokémon", "pokemon", "zelda", "mario", "ea sports", "supercell",
  "mobile legends", "honor of kings", "royal match", "coin master",
  "candy crush", "diablo", "world of warcraft", "overwatch",
  "valorant", "league of legends", "ubisoft", "activision", "xbox",
  "playstation", "nintendo", "blizzard", "riot games", "epic games",
  "honkai", "genshin", "baldur's gate", "elden ring", "god of war",
  "marvel rivals", "helldivers", "palworld", "brawl stars",
  "star rail", "zenless zone zero", "wuthering waves",
  "metal slug", "dark horse", "sony interactive",
];

// ── Description keywords ──────────────────────────────────────────────────
const DESC_KEYWORDS = [
  "game design", "live service", "monetization", "game economy",
  "player retention", "user acquisition", "game development",
  "mobile gaming", "game industry", "f2p", "free to play",
  "game mechanics", "postmortem", "gdc", "digital foundry",
  "level design", "game production", "game analytics",
  "live ops", "battle pass", "season", "game update",
  "revenue", "market", "studio", "publisher",
];

// ── Live Ops specific keywords ─────────────────────────────────────────────
const LIVE_OPS_KEYWORDS = [
  "update", "season", "patch", "roadmap", "battle pass", "event",
  "collab", "anniversary", "balance changes", "new mode", "new map",
  "content update", "limited time", "crossover", "collaboration",
];

interface ScoreInput {
  title: string;
  description: string;
  channelTitle: string;
  trustLevel: TrustLevel;
  isTrusted: boolean;
  viewCount: number;
  publishedAt: number;
  softPenalty: number;
  primaryCategory: VideoFilterChip;
  userBoost?: number;
}

interface ScoreOutput {
  score: number;
  reason: string;
  feedPlacement: FeedPlacement;
}

export function scoreVideo(input: ScoreInput): ScoreOutput {
  const {
    title, description, channelTitle,
    trustLevel, isTrusted, viewCount,
    publishedAt, softPenalty, primaryCategory, userBoost,
  } = input;

  const tl = title.toLowerCase();
  const dl = description.toLowerCase();
  const cl = channelTitle.toLowerCase();

  let score = 30; // base
  const reasons: string[] = [];

  // ── Trust level ──────────────────────────────────────────────────────────
  if (trustLevel === "primary") {
    score += 45;
    reasons.push(`Primary trusted: +45`);
  } else if (trustLevel === "secondary") {
    score += 30;
    reasons.push(`Secondary trusted: +30`);
  } else {
    score -= 10;
    reasons.push(`Unknown channel: -10`);
  }

  // ── Title strong gaming keyword ──────────────────────────────────────────
  const titleKw = STRONG_GAMING_TITLE_KEYWORDS.find((kw) => tl.includes(kw));
  if (titleKw) {
    score += 20;
    reasons.push(`Title keyword "${titleKw}": +20`);
    // Second keyword bonus
    const titleKw2 = STRONG_GAMING_TITLE_KEYWORDS.find((kw) => kw !== titleKw && tl.includes(kw));
    if (titleKw2) {
      score += 10;
      reasons.push(`2nd title keyword "${titleKw2}": +10`);
    }
  }

  // ── Gaming company/franchise keyword ─────────────────────────────────────
  const companyKw = GAMING_COMPANY_KEYWORDS.find((kw) => tl.includes(kw) || cl.includes(kw));
  if (companyKw) {
    score += 10;
    reasons.push(`Franchise "${companyKw}": +10`);
  }

  // ── Description keywords ─────────────────────────────────────────────────
  const descKw = DESC_KEYWORDS.find((kw) => dl.includes(kw));
  if (descKw) {
    score += 10;
    reasons.push(`Desc keyword "${descKw}": +10`);
  }

  // ── Live Ops special boost ────────────────────────────────────────────────
  if (primaryCategory === "live_ops") {
    const hasLiveOpsKw = LIVE_OPS_KEYWORDS.some((kw) => tl.includes(kw) || dl.includes(kw));
    if (hasLiveOpsKw) {
      score += 10;
      reasons.push(`Live Ops keyword: +10`);
    }
    // Boost official channels in live_ops
    if (isTrusted && trustLevel === "primary") {
      score += 5;
      reasons.push(`Primary trusted in live ops: +5`);
    }
  }

  // ── Recency ───────────────────────────────────────────────────────────────
  const ageDays = (Date.now() - publishedAt) / 86_400_000;
  if (ageDays < 30) {
    score += 10;
    reasons.push(`Within 30 days: +10`);
  } else if (ageDays < 180) {
    score += 5;
    reasons.push(`Within 180 days: +5`);
  } else {
    score -= 5;
    reasons.push(`Older than 180 days: -5`);
  }

  // ── View count ────────────────────────────────────────────────────────────
  if (viewCount >= 1_000_000) {
    score += 15;
    reasons.push(`1M+ views: +15`);
  } else if (viewCount >= 200_000) {
    score += 12;
    reasons.push(`200k+ views: +12`);
  } else if (viewCount >= 50_000) {
    score += 8;
    reasons.push(`50k+ views: +8`);
  } else if (viewCount >= 10_000) {
    score += 5;
    reasons.push(`10k+ views: +5`);
  } else if (viewCount >= 3_000) {
    score += 2;
    reasons.push(`3k+ views: +2`);
  } else if (viewCount > 0 && viewCount < 3_000 && trustLevel === "unknown") {
    score -= 15;
    reasons.push(`<3k views (unknown channel): -15`);
  }

  // ── Soft penalties ────────────────────────────────────────────────────────
  if (softPenalty > 0) {
    score -= softPenalty;
    reasons.push(`Soft penalty: -${softPenalty}`);
  }

  // ── User feedback ─────────────────────────────────────────────────────────
  if (userBoost && userBoost !== 0) {
    score += userBoost;
    reasons.push(`User feedback: ${userBoost > 0 ? "+" : ""}${userBoost}`);
  }

  // Cap 0–100
  score = Math.max(0, Math.min(100, score));

  // ── feedPlacement determination ───────────────────────────────────────────
  let feedPlacement: FeedPlacement;
  if (score >= 70 && (isTrusted || score >= 80)) {
    feedPlacement = "main";
  } else if (score >= 45) {
    feedPlacement = "category-history";
  } else {
    feedPlacement = "hidden";
  }

  return { score, reason: reasons.join(" | "), feedPlacement };
}
