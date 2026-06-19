// ─── Hard-block: reject if ANY of these appear in title (case-insensitive) ───
// IMPORTANT: Only block clear non-gaming spam. Do NOT block generic words like
// "business", "strategy", "AI", "design", "technology", "update", "trailer",
// "graphics", "mobile" unless combined with explicit non-gaming context.
export const HARD_BLOCK_TITLE: string[] = [
  // AI / YouTube / make-money automation (very specific phrases only)
  "youtube automation",
  "youtube channel automation",
  "vibe coding",
  "ai agent for business",
  "ai voice agent for business",
  "passive income with ai",
  "make money with ai automation",
  "i turned openclaw",
  "$2,000 with ai",
  "90 days with ai automation",
  "100 hours of vibe coding",
  "make money online fast",
  "earn money online",
  "dropshipping course",
  "affiliate marketing course",
  "make money from home",
  "side hustle income",

  // Finance spam (very specific — never affects gaming business coverage)
  "gold price today",
  "gold rate today",
  "silver price today",
  "stock tips today",
  "share market tips",
  "sensex today",
  "nifty 50 today",
  "crypto tips",
  "bitcoin price today",
  "earn ₹",
  "earn rs ",
  "lakh per month",
  "per month income",
  "paytm cash",
  "dream11 tips",
  "dream11 team",

  // Cricket / regional APK spam
  "cricket apk",
  "wcc3 update",
  "wcc 3 update",
  "real cricket 24",
  "real cricket 25",
  "bgmi apk",
  "pubg apk download",
  "free fire apk",
  "apk download latest",
  "apk update for",
  "ipl fantasy tips",
  "fantasy cricket tips",

  // Gambling spam (journalism like "gambling in video games" must NOT be blocked)
  "rummy tips",
  "rummy tricks",
  "rummy earning",
  "rummy kaise khele",
  "teen patti tricks",
  "online casino tips",
  "casino tricks",
  "casino earn",
  "betting tips today",
  "sports betting tips",
  "bet and win guaranteed",
  "gambling tricks",

  // Bollywood / OTT / celebrity (very specific)
  "bollywood gossip",
  "bollywood movie trailer 2025",
  "new hindi web series",
  "ott platform release",
  "celebrity gossip",
  "hindi movie review",
];

// ─── Hard-block: reject if channelTitle clearly matches spam categories ───────
// Keep very specific — do NOT block "mobile gaming" or generic business channels
export const HARD_BLOCK_CHANNEL: string[] = [
  "bollywood",
  "tollywood",
  "cricket live score",
  "cricket update channel",
  "gold price",
  "stock market tips",
  "earn money channel",
  "forex trading tips",
  "rummy earn",
  "teen patti",
  "satta matka",
];

// ─── Non-English script detection (title only) ────────────────────────────────
export const NON_ENGLISH_RE =
  /[\u0900-\u097F\u0600-\u06FF\uAC00-\uD7AF\u3040-\u30FF\u0E00-\u0E7F]/;

// Note: CJK (Chinese/Japanese/Korean) excluded from title block since some
// legit gaming analysis channels post in English with CJK in description.
// We still check title only.

// ─── Clickbait penalty patterns (-15 each) ────────────────────────────────────
export const CLICKBAIT_PATTERNS: string[] = [
  "😱😱",
  "🤯🤯",
  "🤑🤑",
  "🔥🔥🔥",
  "😳😳",
  "you won't believe",
  "secret revealed",
  "100k in ",
  "get rich",
  "big news!!!",
  "breaking!!!",
];

// ─── Soft penalty patterns (-10 each) ────────────────────────────────────────
export const SOFT_BLOCK_KEYWORDS: string[] = [
  "let's play",
  "lets play",
  "playing for the first time",
  "funny moments",
  "trolling in",
  "rage quit",
  "satisfying moments",
  "funniest moments",
];

export function isHardBlocked(
  title: string,
  _desc: string,
  channelTitle: string
): { blocked: boolean; reason: string } {
  const tl = title.toLowerCase();
  const cl = channelTitle.toLowerCase();

  // Non-English script in title (Devanagari, Arabic, Korean, Japanese, Thai)
  if (NON_ENGLISH_RE.test(title)) {
    return { blocked: true, reason: "Non-English script in title" };
  }

  for (const kw of HARD_BLOCK_TITLE) {
    if (tl.includes(kw)) {
      return { blocked: true, reason: `Blocked title keyword: "${kw}"` };
    }
  }

  for (const kw of HARD_BLOCK_CHANNEL) {
    if (cl.includes(kw)) {
      return { blocked: true, reason: `Blocked channel: "${kw}"` };
    }
  }

  return { blocked: false, reason: "" };
}

export function getSoftPenalty(title: string): number {
  const tl = title.toLowerCase();
  let penalty = 0;

  for (const kw of SOFT_BLOCK_KEYWORDS) {
    if (tl.includes(kw)) penalty += 10;
  }
  for (const kw of CLICKBAIT_PATTERNS) {
    if (title.includes(kw) || tl.includes(kw.toLowerCase())) penalty += 15;
  }
  const emojiCount = (title.match(/\p{Emoji}/gu) ?? []).length;
  if (emojiCount > 5) penalty += 10;

  return penalty;
}
