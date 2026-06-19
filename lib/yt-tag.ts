import type { VideoTag, VideoFilterChip } from "./yt-types";

interface TagRule {
  tag: VideoTag;
  titleKeywords: string[];
  descKeywords: string[];
  channelKeywords: string[];
}

const TAG_RULES: TagRule[] = [
  {
    tag: "Game Announcements",
    titleKeywords: ["reveal trailer", "game announcement", "state of play", "nintendo direct", "game awards", "out now", "launch day", "gameplay reveal", "new ip", "game reveal", "coming soon", "release date announced", "official trailer", "launch trailer", "game showcase"],
    descKeywords: ["reveal", "announcement", "official trailer", "launch trailer", "new game"],
    channelKeywords: ["playstation", "xbox", "nintendo", "bethesda", "rockstar", "ubisoft", "capcom", "bandai namco", "square enix", "2k games", "sega"],
  },
  {
    tag: "Game Design",
    titleKeywords: ["game design", "mechanics", "level design", "game ux", "game ui", "progression system", "difficulty", "onboarding", "game feel", "core loop", "meta game", "systems design", "reward system", "game mechanics", "design lesson", "how games work", "game psychology", "game structure", "game loop"],
    descKeywords: ["game design", "mechanics", "level design", "game feel", "core loop", "systems design"],
    channelKeywords: ["gmtk", "game maker's toolkit", "design doc", "adam millard", "architect of games", "game wisdom", "snoman", "daryl talks", "nick on gaming", "game explainers", "crg explains"],
  },
  {
    tag: "Mobile Gaming",
    titleKeywords: ["mobile game", "mobile gaming", "android game", "ios game", "f2p", "free-to-play", "gacha", "hypercasual", "casual game", "app store", "google play", "top grossing", "mobile market", "mobile industry", "mobile live ops"],
    descKeywords: ["mobile game", "f2p", "gacha", "app store", "google play", "mobile gaming", "hypercasual"],
    channelKeywords: ["naavik", "deconstructor", "2.5 gamers", "pocket gamer", "mobilegamer", "mobile gamer", "appmagic", "sensor tower"],
  },
  {
    tag: "Business / Strategy",
    titleKeywords: ["acquisition", "merger", "studio closure", "layoffs", "publisher strategy", "gaming company", "business analysis", "gaming market", "revenue analysis", "game launch strategy", "market performance", "stop killing games", "game rights", "union", "game company"],
    descKeywords: ["acquisition", "publisher", "gaming company", "market strategy"],
    channelKeywords: ["bellular", "inside games", "naavik", "deconstructor", "gamesindustry", "upper echelon", "people make games", "cnbc"],
  },
  {
    tag: "Live Ops",
    titleKeywords: ["live ops", "liveops", "live service", "season update", "new season", "battle pass", "collab", "crossover", "collaboration", "event update", "content update", "town hall", "balance update", "meta update", "game update", "patch notes", "big update", "major update", "new mode", "anniversary", "roadmap", "content drop", "new map"],
    descKeywords: ["live ops", "live service", "season", "battle pass", "event", "update", "content drop", "roadmap"],
    channelKeywords: ["clash of clans", "clash royale", "fortnite", "roblox", "genshin", "honkai", "call of duty", "pubg mobile", "supercell", "apex legends", "brawl stars"],
  },
  {
    tag: "Monetization",
    titleKeywords: ["monetization", "iap", "microtransaction", "battle pass monetization", "arpdau", "ltv", "how games make money", "revenue model", "game economy design", "spending", "whales", "free to play revenue", "mtx", "in-app purchase", "monetization model"],
    descKeywords: ["monetization", "iap", "arpdau", "ltv", "revenue model", "in-app purchase"],
    channelKeywords: ["deconstructor", "naavik", "2.5 gamers"],
  },
  {
    tag: "Deep Dives",
    titleKeywords: ["documentary", "making of", "postmortem", "deep dive", "history of", "how it was made", "behind the scenes", "explained", "breakdown analysis", "dev diary", "devlog", "game documentary", "the story of", "rise and fall", "development story", "gdc talk", "design breakdown"],
    descKeywords: ["documentary", "making of", "postmortem", "history of", "behind the scenes"],
    channelKeywords: ["noclip", "people make games", "gdc", "archipel", "ahoy", "gaming historian", "did you know gaming", "mark darrah", "masahiro sakurai"],
  },
  {
    tag: "Tech / Graphics",
    titleKeywords: ["digital foundry", "tech breakdown", "frame rate analysis", "dlss", "ray tracing", "graphics analysis", "performance analysis", "fps analysis", "graphics comparison", "rendering breakdown", "hands-on dlss", "frame generation", "upscaling", "unreal engine 5", "nanite", "lumen", "game engine", "game performance"],
    descKeywords: ["digital foundry", "frame rate", "dlss", "ray tracing", "rendering", "unreal engine"],
    channelKeywords: ["digital foundry", "df clips", "noclip", "unreal engine", "unity"],
  },
  {
    tag: "Industry News",
    titleKeywords: ["gaming industry", "game industry news", "layoffs", "acquisition", "studio closes", "publisher news", "quarterly earnings", "market analysis", "stop killing games", "game regulation", "game law", "industry trends", "gaming market"],
    descKeywords: ["industry", "layoffs", "acquisition", "market report", "studio"],
    channelKeywords: ["gamesindustry", "inside games", "bellular", "polygon", "cnbc", "people make games"],
  },
  {
    tag: "Game Economy",
    titleKeywords: ["game economy", "economy design", "game balance", "progression design", "reward loop", "resource management", "gacha rates", "monetization system", "f2p economy", "currency design", "progression economy"],
    descKeywords: ["game economy", "economy design", "balance", "reward loop"],
    channelKeywords: ["deconstructor", "naavik"],
  },
  {
    tag: "UA / Marketing",
    titleKeywords: ["user acquisition", "ua strategy", "game marketing", "app store optimization", "aso", "cpi", "roas", "game ads", "creative strategy", "marketing mobile games", "performance marketing"],
    descKeywords: ["user acquisition", "ua strategy", "aso", "cpi", "roas"],
    channelKeywords: ["sensor tower", "appmagic"],
  },
  {
    tag: "Player Behavior",
    titleKeywords: ["player behavior", "player psychology", "retention analysis", "engagement analysis", "churn", "why players quit", "why players play", "habit loop", "player motivation", "session length", "player data analysis"],
    descKeywords: ["player behavior", "retention", "engagement", "player psychology", "churn"],
    channelKeywords: [],
  },
  {
    tag: "Production",
    titleKeywords: ["game production", "project management game", "game development process", "agile game dev", "game studio workflow", "producer game dev", "crunch", "development process", "dev sprint"],
    descKeywords: ["production", "project management", "development process", "game producer"],
    channelKeywords: ["mark darrah", "gdc"],
  },
];

export function tagVideo(title: string, desc: string, channelTitle: string): VideoTag[] {
  const tl = title.toLowerCase();
  const dl = desc.toLowerCase();
  const cl = channelTitle.toLowerCase();
  const tags: VideoTag[] = [];

  for (const rule of TAG_RULES) {
    const titleMatch = rule.titleKeywords.some((kw) => tl.includes(kw));
    const descMatch = rule.descKeywords.some((kw) => dl.includes(kw));
    const channelMatch = rule.channelKeywords.some((kw) => cl.includes(kw));
    if (titleMatch || descMatch || channelMatch) {
      tags.push(rule.tag);
    }
  }
  return tags.length > 0 ? tags.slice(0, 6) : ["Industry News"];
}

// ── Tag → filter category mapping ─────────────────────────────────────────
const TAG_TO_FILTER: Partial<Record<VideoTag, VideoFilterChip>> = {
  "Game Announcements":  "game_announcements",
  "Game Design":         "game_design",
  "Mobile Gaming":       "mobile_gaming",
  "Business / Strategy": "business",
  "Live Ops":            "live_ops",
  "Monetization":        "monetization",
  "Deep Dives":          "deep_dives",
  "Tech / Graphics":     "tech",
  "Industry News":       "industry_news",
  "New Releases":        "game_announcements",
  "Game Economy":        "monetization",
  "UA / Marketing":      "business",
  "Player Behavior":     "game_design",
  "Production":          "deep_dives",
};

export function getFilterCategories(
  tags: VideoTag[],
  primaryCategory: VideoFilterChip
): VideoFilterChip[] {
  const cats = new Set<VideoFilterChip>([primaryCategory]);
  for (const tag of tags) {
    const fc = TAG_TO_FILTER[tag];
    if (fc) cats.add(fc);
  }
  return Array.from(cats);
}

// ── PM usefulness signal: does this video have strong PM value? ────────────
const PM_USEFUL_TITLE_KEYWORDS = [
  "monetization", "live ops", "retention", "user acquisition", "game economy",
  "f2p", "free to play", "mobile gaming", "game analytics", "player behavior",
  "game design", "game industry", "business analysis", "market analysis",
  "postmortem", "gdc", "game development", "making of", "deep dive",
  "battle pass", "season update", "game announcement", "reveal trailer",
  "game strategy", "product management", "live service", "arpdau", "ltv",
];

export function hasPMValue(title: string, desc: string): boolean {
  const tl = title.toLowerCase();
  const dl = desc.toLowerCase();
  return PM_USEFUL_TITLE_KEYWORDS.some((kw) => tl.includes(kw) || dl.includes(kw));
}
