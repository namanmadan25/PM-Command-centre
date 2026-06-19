export type SourceCategory = "mobile" | "console_pc" | "business" | "development" | "community";
export type SourceFormat = "site" | "newsletter" | "podcast" | "forum";

export interface RSSSourceDef {
  id: string;
  name: string;
  rss: string;
  site: string;
  categories: SourceCategory[];
  format: SourceFormat;
  enabled: boolean;
}

export interface Article {
  id: string;
  title: string;
  description: string;
  url: string;
  pubDate: number;
  sourceName: string;
  sourceId: string;
  sourceUrl: string;
  categories: SourceCategory[];
  imageUrl: string | null;
  tags: string[];
}

export const ALL_RSS_SOURCES: RSSSourceDef[] = [
  { id: "gamesindustry", name: "GamesIndustry.biz", rss: "https://www.gamesindustry.biz/rss/all", site: "https://www.gamesindustry.biz", categories: ["business", "console_pc"], format: "site", enabled: true },
  { id: "gamesbeat", name: "GamesBeat", rss: "https://venturebeat.com/games/feed/", site: "https://venturebeat.com/games/", categories: ["business", "mobile", "console_pc"], format: "site", enabled: true },
  { id: "pcgamer", name: "PC Gamer", rss: "https://www.pcgamer.com/rss/", site: "https://www.pcgamer.com/", categories: ["console_pc"], format: "site", enabled: true },
  { id: "thegamebusiness", name: "The Game Business", rss: "https://christopherdring.substack.com/feed", site: "https://substack.com/@christopherdring", categories: ["business", "console_pc"], format: "newsletter", enabled: true },
  { id: "gamecraft", name: "Gamecraft", rss: "https://gamecraft.substack.com/feed", site: "https://www.gamecraft.gg/", categories: ["business", "development"], format: "newsletter", enabled: true },
  { id: "naavik", name: "Naavik Digest", rss: "https://naavik.co/feed/", site: "https://naavik.co/", categories: ["mobile", "business"], format: "newsletter", enabled: true },
  { id: "gfinity", name: "Gfinity Esports", rss: "https://www.gfinityesports.com/feed/", site: "https://www.gfinityesports.com/", categories: ["console_pc", "community"], format: "site", enabled: true },
  { id: "ignindia", name: "IGN India", rss: "https://in.ign.com/rss/all", site: "https://in.ign.com/", categories: ["console_pc", "community"], format: "site", enabled: true },
  { id: "gamesradar", name: "GamesRadar+", rss: "https://www.gamesradar.com/feeds/all.xml", site: "https://www.gamesradar.com/", categories: ["console_pc", "community"], format: "site", enabled: true },
  { id: "gamedeveloper", name: "Game Developer", rss: "https://www.gamedeveloper.com/rss.xml", site: "https://www.gamedeveloper.com/", categories: ["development", "business"], format: "site", enabled: true },
  { id: "gamediscoverco", name: "GameDiscoverCo", rss: "https://newsletter.gamediscover.co/feed", site: "https://newsletter.gamediscover.co/", categories: ["business", "development"], format: "newsletter", enabled: true },
  { id: "arstechnica", name: "Ars Technica Gaming", rss: "https://arstechnica.com/gaming/feed/", site: "https://arstechnica.com/gaming/", categories: ["console_pc", "business"], format: "site", enabled: true },
  { id: "deconstructoroffun", name: "Deconstructor of Fun", rss: "https://www.deconstructoroffun.com/blog?format=rss", site: "https://www.deconstructoroffun.com/", categories: ["mobile", "business"], format: "newsletter", enabled: true },
  { id: "alinea", name: "Alinea Insight", rss: "https://alinea-insight.substack.com/feed", site: "https://alinea-insight.substack.com/", categories: ["business", "mobile", "console_pc"], format: "newsletter", enabled: true },
  { id: "eurogamer", name: "Eurogamer", rss: "https://www.eurogamer.net/feed", site: "https://www.eurogamer.net/", categories: ["console_pc", "community"], format: "site", enabled: true },
  { id: "elitegamedevs", name: "Elite Game Developers", rss: "https://elitegamedevelopers.substack.com/feed", site: "https://www.elitegamedevelopers.com/", categories: ["development", "business"], format: "newsletter", enabled: true },
];

export const SUGGESTED_SOURCES: RSSSourceDef[] = [
  { id: "mobilegamer", name: "Mobile Gamer Biz", rss: "https://mobilegamer.biz/feed/", site: "https://mobilegamer.biz/", categories: ["mobile", "business"], format: "site", enabled: false },
  { id: "pocketgamer", name: "Pocket Gamer", rss: "https://www.pocketgamer.com/rss/", site: "https://www.pocketgamer.com/", categories: ["mobile", "business"], format: "site", enabled: false },
  { id: "kotaku", name: "Kotaku", rss: "https://kotaku.com/rss", site: "https://kotaku.com/", categories: ["console_pc", "community"], format: "site", enabled: false },
  { id: "polygon", name: "Polygon", rss: "https://www.polygon.com/rss/index.xml", site: "https://www.polygon.com/", categories: ["console_pc", "community"], format: "site", enabled: false },
  { id: "theverge_gaming", name: "The Verge Gaming", rss: "https://www.theverge.com/games/rss/index.xml", site: "https://www.theverge.com/games", categories: ["console_pc", "business"], format: "site", enabled: false },
  { id: "wired_games", name: "Wired Gaming", rss: "https://www.wired.com/feed/tag/gaming/rss", site: "https://www.wired.com/tag/gaming/", categories: ["console_pc", "business"], format: "site", enabled: false },
];

const TAG_KEYWORDS: [string, string[]][] = [
  ["Mobile", ["mobile game", "ios game", "android game", "google play", "app store game", "f2p", "free-to-play", "gacha", "hypercasual", "mobile gaming", "casual game"]],
  ["New Release", ["launches", " released", "out now", "available now", "launch date", "debut", "first look", "arrives on", "coming to", "just dropped", "ships today", "launch trailer", "now available", "release date"]],
  ["Update", ["update", "patch notes", "hotfix", "new season", "season update", "content update", "new version", "new update", "weekly update", "major update", "live ops"]],
  ["Layoffs", ["layoff", "layoffs", "redundanc", "job cut", "let go", "studio closure", "closes down", "shutting down", "shut down", "dissolved", "reductions", "headcount", "workforce reduction"]],
  ["PC / Console", ["xbox", "playstation", "nintendo switch", "steam", "pc game", "console game", "ps5", "ps4", "xbox series", "game pass", "epic games store", "nintendo", "sony"]],
  ["Esports", ["esport", "tournament", "championship", "competitive gaming", "esports league", "pro play", "world championship", "major tournament", "competitive scene"]],
  ["Monetization", ["microtransaction", "mtx", "battle pass", "season pass", "monetization", "loot box", "in-app purchase", "iap", "subscription model", "dlc", "live service", "cosmetics"]],
  ["Business", ["acquisition", "merger", "acquires", "acquired by", "funding round", "investment", "ipo", "valuation", "takes over", "buys studio", "signs deal", "partnership", "deal worth", "raise"]],
  ["AI", ["artificial intelligence", " ai ", "machine learning", "generative ai", "ai-generated", "ai tools", "openai", "llm", "ai game", "procedural"]],
  ["Industry", ["market share", "quarterly results", "annual report", "earnings", "revenue report", "player count", "active users", "financial results", "downloads", "installs", "market data"]],
  ["Announcement", ["announced", "reveals", "unveils", "teased", "trailer", "showcase", "state of play", "direct", "preview", "reveal", "leaked", "rumored"]],
];

function classifyArticle(title: string, desc: string): string[] {
  const text = (title + " " + desc).toLowerCase();
  const tags: string[] = [];
  for (const [tag, keywords] of TAG_KEYWORDS) {
    if (keywords.some((kw) => text.includes(kw))) tags.push(tag);
  }
  return tags.length > 0 ? tags.slice(0, 4) : ["Industry"];
}

function extractCdata(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, "i"));
  return m ? m[1].trim() : "";
}

function extractPlain(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? m[1].replace(/<[^>]+>/g, "").trim() : "";
}

function extractTag(xml: string, tag: string): string {
  return extractCdata(xml, tag) || extractPlain(xml, tag);
}

function extractLink(itemXml: string, isAtom: boolean): string {
  if (isAtom) {
    const m = itemXml.match(/<link[^>]*href="([^"]+)"/i);
    return m ? m[1] : "";
  }
  const cdata = extractCdata(itemXml, "link");
  if (cdata) return cdata;
  const plain = itemXml.match(/<link>([^<]+)<\/link>/i);
  return plain ? plain[1].trim() : "";
}

function extractImage(itemXml: string): string | null {
  let m = itemXml.match(/<media:content[^>]*url="([^"]+)"[^>]*type="image/i);
  if (m) return m[1];
  m = itemXml.match(/<media:thumbnail[^>]*url="([^"]+)"/i);
  if (m) return m[1];
  m = itemXml.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image/i);
  if (m) return m[1];
  m = itemXml.match(/<img[^>]*src="(https?:\/\/[^"]+)"/i);
  if (m && !m[1].includes("pixel") && !m[1].includes("tracking") && !m[1].includes("1x1")) return m[1];
  return null;
}

function cleanHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseRSSFeed(xml: string, source: RSSSourceDef): Article[] {
  const isAtom = /<feed[\s>]/i.test(xml);
  const itemTag = isAtom ? "entry" : "item";
  const itemRe = new RegExp(`<${itemTag}[\\s>]([\\s\\S]*?)<\\/${itemTag}>`, "gi");
  const articles: Article[] = [];
  let match;
  while ((match = itemRe.exec(xml)) !== null) {
    const item = match[1];
    const title = cleanHtml(extractTag(item, "title"));
    if (!title) continue;
    const url = extractLink(item, isAtom);
    if (!url || !url.startsWith("http")) continue;
    const rawDesc =
      extractCdata(item, "description") ||
      extractCdata(item, "summary") ||
      extractCdata(item, "content") ||
      extractPlain(item, "description") ||
      extractPlain(item, "summary") ||
      extractPlain(item, "content");
    const description = cleanHtml(rawDesc).substring(0, 400);
    const rawDate = isAtom
      ? extractTag(item, "published") || extractTag(item, "updated")
      : extractTag(item, "pubDate") || extractTag(item, "dc:date");
    const ts = rawDate ? new Date(rawDate).getTime() : Date.now();
    const imageUrl = extractImage(item);
    const tags = classifyArticle(title, description);
    articles.push({
      id: url,
      title,
      description,
      url,
      pubDate: isNaN(ts) ? Date.now() : ts,
      sourceName: source.name,
      sourceId: source.id,
      sourceUrl: source.site,
      categories: source.categories,
      imageUrl,
      tags,
    });
    if (articles.length >= 25) break;
  }
  return articles;
}

export async function fetchFeed(source: RSSSourceDef): Promise<Article[]> {
  try {
    const res = await fetch(source.rss, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PvZ2-PM-CC/1.0)",
        Accept: "application/rss+xml, application/atom+xml, text/xml, application/xml, */*",
      },
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRSSFeed(xml, source);
  } catch {
    return [];
  }
}
