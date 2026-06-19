import type { VideoFilterChip, TrustLevel } from "./yt-types";

export interface TrustedChannelDef {
  keywords: string[]; // partial match on channelTitle.toLowerCase()
  level: TrustLevel;
  categories: VideoFilterChip[];
}

export const TRUSTED_CHANNELS: TrustedChannelDef[] = [
  // ── PRIMARY: Game Design / Analysis ─────────────────────────────────
  { keywords: ["game maker's toolkit", "gmtk"], level: "primary", categories: ["game_design", "deep_dives"] },
  { keywords: ["design doc"], level: "primary", categories: ["game_design", "deep_dives"] },
  { keywords: ["adam millard", "architect of games"], level: "primary", categories: ["game_design"] },
  { keywords: ["game wisdom"], level: "primary", categories: ["game_design"] },
  { keywords: ["snoman gaming"], level: "primary", categories: ["game_design"] },
  { keywords: ["daryl talks games"], level: "primary", categories: ["game_design"] },
  { keywords: ["nick on gaming"], level: "primary", categories: ["game_design"] },
  { keywords: ["mark brown"], level: "primary", categories: ["game_design"] },
  { keywords: ["the game explainers"], level: "primary", categories: ["game_design", "deep_dives"] },
  { keywords: ["crg explains"], level: "primary", categories: ["game_design"] },

  // ── PRIMARY: Documentary / Development ──────────────────────────────
  { keywords: ["noclip", "/noclip"], level: "primary", categories: ["deep_dives", "tech"] },
  { keywords: ["people make games"], level: "primary", categories: ["deep_dives", "business"] },
  { keywords: ["gdcvault", "gdc", "game developers conference"], level: "primary", categories: ["game_design", "deep_dives", "tech"] },
  { keywords: ["archipel"], level: "primary", categories: ["deep_dives", "tech"] },
  { keywords: ["ahoy"], level: "primary", categories: ["deep_dives"] },
  { keywords: ["didyouknowgaming", "did you know gaming"], level: "primary", categories: ["deep_dives"] },
  { keywords: ["masahiro sakurai"], level: "primary", categories: ["game_design", "deep_dives"] },
  { keywords: ["mark darrah"], level: "primary", categories: ["deep_dives", "business"] },
  { keywords: ["boundary break"], level: "primary", categories: ["deep_dives", "tech"] },
  { keywords: ["restart fanzine"], level: "secondary", categories: ["deep_dives"] },

  // ── PRIMARY: Business / Mobile / Strategy ───────────────────────────
  { keywords: ["naavik"], level: "primary", categories: ["business", "mobile_gaming"] },
  { keywords: ["deconstructor of fun"], level: "primary", categories: ["business", "mobile_gaming", "monetization"] },
  { keywords: ["2.5 gamers"], level: "primary", categories: ["mobile_gaming", "business"] },
  { keywords: ["gamemakers", "game makers"], level: "primary", categories: ["business", "mobile_gaming"] },
  { keywords: ["gamediscoverco", "simon carless"], level: "primary", categories: ["business"] },
  { keywords: ["sensor tower"], level: "primary", categories: ["business", "mobile_gaming"] },
  { keywords: ["appmagic"], level: "primary", categories: ["business", "mobile_gaming"] },
  { keywords: ["newzoo"], level: "primary", categories: ["business", "mobile_gaming"] },
  { keywords: ["pocketgamer", "pocket gamer"], level: "primary", categories: ["mobile_gaming", "business"] },
  { keywords: ["mobilegamer", "mobile gamer biz"], level: "primary", categories: ["mobile_gaming", "business"] },
  { keywords: ["gamesindustry", "games industry"], level: "primary", categories: ["business", "industry_news"] },

  // ── PRIMARY: Tech / Graphics ─────────────────────────────────────────
  { keywords: ["digital foundry"], level: "primary", categories: ["tech", "deep_dives"] },
  { keywords: ["df clips"], level: "primary", categories: ["tech"] },
  { keywords: ["unreal engine"], level: "primary", categories: ["tech", "deep_dives"] },
  { keywords: ["unity"], level: "secondary", categories: ["tech", "deep_dives"] },

  // ── PRIMARY: Official Publishers / Studios (Announcements / Live Ops)
  { keywords: ["playstation"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["xbox"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["nintendo of america", "nintendo"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["bethesda softworks", "bethesda"], level: "primary", categories: ["game_announcements", "deep_dives"] },
  { keywords: ["riot games"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["blizzard entertainment", "blizzard"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["supercell"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["clash of clans"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["clash royale"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["electronic arts", "ea sports", "ea originals", "ea games"], level: "primary", categories: ["game_announcements", "live_ops", "business"] },
  { keywords: ["apex legends"], level: "primary", categories: ["live_ops"] },
  { keywords: ["the sims"], level: "primary", categories: ["live_ops"] },
  { keywords: ["fortnite"], level: "primary", categories: ["live_ops", "game_announcements"] },
  { keywords: ["roblox"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["call of duty"], level: "primary", categories: ["live_ops", "game_announcements"] },
  { keywords: ["pubg mobile", "pubg corp"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["genshin impact", "hoyoverse", "mihoyo"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["honkai"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["pokémon", "pokemon"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["2k games"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["sega"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["capcom"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["bandai namco"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["ubisoft"], level: "primary", categories: ["game_announcements", "live_ops"] },
  { keywords: ["square enix"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["rockstar games"], level: "primary", categories: ["game_announcements"] },
  { keywords: ["epic games"], level: "primary", categories: ["live_ops", "business"] },
  { keywords: ["minecraft", "mojang"], level: "primary", categories: ["live_ops"] },
  { keywords: ["brawl stars"], level: "primary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["royal match"], level: "secondary", categories: ["live_ops", "mobile_gaming"] },
  { keywords: ["coin master"], level: "secondary", categories: ["live_ops", "mobile_gaming"] },

  // ── SECONDARY: Gaming News / Commentary ─────────────────────────────
  { keywords: ["ign"], level: "secondary", categories: ["game_announcements", "industry_news"] },
  { keywords: ["gamespot"], level: "secondary", categories: ["game_announcements", "industry_news"] },
  { keywords: ["polygon"], level: "secondary", categories: ["deep_dives", "business", "industry_news"] },
  { keywords: ["skill up"], level: "secondary", categories: ["deep_dives", "game_announcements"] },
  { keywords: ["bellular news", "bellular"], level: "secondary", categories: ["business", "deep_dives", "industry_news"] },
  { keywords: ["inside games"], level: "secondary", categories: ["business", "industry_news"] },
  { keywords: ["kinda funny"], level: "secondary", categories: ["game_announcements"] },
  { keywords: ["easy allies"], level: "secondary", categories: ["game_announcements"] },
  { keywords: ["upper echelon"], level: "secondary", categories: ["business", "deep_dives"] },
  { keywords: ["act man"], level: "secondary", categories: ["deep_dives"] },
  { keywords: ["eurogamer"], level: "secondary", categories: ["game_announcements", "industry_news"] },
  { keywords: ["gaming historian"], level: "secondary", categories: ["deep_dives"] },
  { keywords: ["accursed farms"], level: "secondary", categories: ["business", "deep_dives"] },
  { keywords: ["cnbc television", "cnbc"], level: "secondary", categories: ["business", "industry_news"] },
];

export function classifyChannel(channelTitle: string): {
  level: TrustLevel;
  categories: VideoFilterChip[];
  isTrusted: boolean;
} {
  const cl = channelTitle.toLowerCase();
  for (const def of TRUSTED_CHANNELS) {
    if (def.keywords.some((k) => cl.includes(k))) {
      return { level: def.level, categories: def.categories, isTrusted: true };
    }
  }
  return { level: "unknown", categories: [], isTrusted: false };
}
