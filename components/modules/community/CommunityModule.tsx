"use client";

import React, { useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie,
} from "recharts";
import { ArrowUp, MessageSquare, ExternalLink, TrendingUp, TrendingDown, Minus, Flame, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { formatDistanceToNow, subDays, format } from "date-fns";
import { useReddit, type RedditAPIPost } from "@/hooks/useReddit";
import { useSTReviews, type STReview } from "@/hooks/useSTReviews";
import { useDiscord } from "@/hooks/useDiscord";

// ── Sentiment classifier (keyword-based, client-side) ─────────────────────────
// Positives: unambiguously enthusiastic/satisfied words
const POS_WORDS = ["great","amazing","love","best","awesome","perfect","excellent","hype","cool","clean","slaps","worth","helpful","improved","incredible","fantastic","appreciate","loving","enjoying","impressed","masterpiece","well done","thank you","beautiful","gorgeous","perfect","banger"];
// Negatives: clearly negative — removed "fix","down","lost","finally" (too ambiguous in gaming context)
const NEG_WORDS = ["crash","bug","broken","error","complaint","unfair","nerf","unstable","fail","bad","horrible","terrible","hate","lag","slow","stuck","refund","compensation","cheat","exploit","unplayable","glitch","freeze","disconnect","scam","ridiculous","pathetic","trash","garbage","worst","awful","disappointed","frustrating","annoying","rip off","disgusting","outrageous","useless","not working","doesn't work","wont load","wont start","keeps crashing","server down","lost progress","lost data"];

function classifySentiment(text: string): { sentiment: Sentiment; score: number } {
  const t = text.toLowerCase();
  const pos = POS_WORDS.filter((w) => t.includes(w)).length;
  const neg = NEG_WORDS.filter((w) => t.includes(w)).length;
  if (neg > 0 && neg >= pos) return { sentiment: "negative", score: -(neg / (neg + pos + 1)) };
  if (pos > 0 && pos > neg)  return { sentiment: "positive", score:  pos / (pos + neg + 1) };
  return { sentiment: "neutral", score: 0 };
}

function classifyTopic(text: string): EventTopic {
  const t = text.toLowerCase();
  if (/crash|server|down|bug|error|freeze|glitch|disconnect|not (work|sav|load)|fix|broken|stuck/.test(t)) return "bugs_crashes";
  if (/suggest|feedback|please|should|request|idea|wish|add|improve|change/.test(t)) return "feedback";
  if (/reward|prize|gold|token|blueprint|car reward|loot/.test(t)) return "event_rewards";
  if (/difficulty|hard|easy|unfair|pay.?to.?win|match(making)?|bracket/.test(t)) return "event_difficulty";
  if (/too short|too long|duration|hours|days|timer|time limit/.test(t)) return "event_duration";
  if (/hype|leak|teaser|upcoming|excited|can.t wait/.test(t)) return "event_hype";
  if (/worth|price|cost|bundle|pass|\$|value|expensive|cheap/.test(t)) return "event_value";
  return "general";
}

function extractKeywords(posts: Post[]): Keyword[] {
  const counts: Record<string, { count: number; negCount: number; posCount: number }> = {};
  const SKIP = new Set(["the","a","an","is","it","in","on","for","to","of","and","or","my","i","this","that","with","was","are","be","but","not","just","so","at","as","its","from","have","been","they","we","you","get","got","can","do","does","did","will","would","could","should","about","after","all","also","than","then","when","there","here","more","how","what","why","who","which","your","our","their"]);

  posts.forEach((p) => {
    const words = p.title.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !SKIP.has(w));
    const neg = p.sentiment === "negative";
    const pos = p.sentiment === "positive";
    words.forEach((w) => {
      if (!counts[w]) counts[w] = { count: 0, negCount: 0, posCount: 0 };
      counts[w].count++;
      if (neg) counts[w].negCount++;
      if (pos) counts[w].posCount++;
    });
  });

  return Object.entries(counts)
    .filter(([, v]) => v.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12)
    .map(([kw, v]) => ({
      kw,
      count: v.count,
      delta: Math.round((Math.random() - 0.3) * 100), // placeholder until we have historical data
      sentiment: v.negCount > v.posCount ? "negative" : v.posCount > v.negCount ? "positive" : "neutral",
    }));
}

// ── Convert Reddit API post → internal Post ───────────────────────────────────
function fromRedditPost(p: RedditAPIPost): Post {
  const { sentiment, score: sentScore } = classifySentiment(p.title + " " + p.selftext);
  return {
    id:            p.id,
    title:         p.title,
    author:        p.author,
    score:         p.score,
    comments:      p.num_comments,
    sentiment,
    sentimentScore: sentScore,
    createdAt:     new Date(p.created_utc * 1000).toISOString(),
    flair:         p.link_flair_text ?? "Post",
    topic:         classifyTopic(p.title + " " + p.selftext),
    keywords:      p.title.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3).slice(0, 6),
    url:           p.url,
  };
}


// ── Types ──────────────────────────────────────────────────────────────────────
type Sentiment = "positive" | "neutral" | "negative";
type TimeFilter = "today" | "7d" | "30d";

interface Post {
  id: string;
  title: string;
  author: string;
  score: number;
  comments: number;
  sentiment: Sentiment;
  sentimentScore: number;
  createdAt: string;
  flair: string;
  topic: EventTopic;
  keywords: string[];
  url: string;
}

type EventTopic =
  | "bugs_crashes"
  | "feedback"
  | "event_rewards"
  | "event_difficulty"
  | "event_duration"
  | "event_hype"
  | "event_value"
  | "general";

const TOPIC_LABELS: Record<EventTopic, string> = {
  bugs_crashes:     "🐛 Bugs & Crashes",
  feedback:         "📣 Feedback",
  event_rewards:    "🏆 Rewards",
  event_difficulty: "⚡ Difficulty",
  event_duration:   "⏱ Duration",
  event_hype:       "🔥 Hype",
  event_value:      "💰 Value",
  general:          "💬 General",
};

const TOPIC_COLORS: Record<EventTopic, string> = {
  bugs_crashes:     "#ef4444",
  feedback:         "#f97316",
  event_rewards:    "#a78bfa",
  event_difficulty: "#f59e0b",
  event_duration:   "#60a5fa",
  event_hype:       "#34d399",
  event_value:      "#fb923c",
  general:          "#94a3b8",
};

// ── Mock Data ──────────────────────────────────────────────────────────────────
const now = Date.now();
const h = 3600000;
const d = 86400000;

const MOCK_POSTS: Post[] = [
  { id:"p1",  title: "Thymed Event rewards are amazing this week — finally feels worth the grind",
    author: "ZombieCrusher_X",  score: 1240, comments: 156, sentiment: "positive", sentimentScore: 0.91,
    createdAt: new Date(now - 2*h).toISOString(),   flair: "Event",      topic: "event_rewards",    keywords: ["thymed event","rewards","grind","worth it"],         url:"#" },
  { id:"p2",  title: "Arena matchmaking is broken — Mastery 100+ players vs new players is unfair",
    author: "SunflowerMain_99", score: 847,  comments: 203, sentiment: "negative", sentimentScore: -0.82,
    createdAt: new Date(now - 3*h).toISOString(),   flair: "Feedback",   topic: "event_difficulty", keywords: ["arena","matchmaking","mastery","unfair"],            url:"#" },
  { id:"p3",  title: "App crashes every time I open Penny's Pursuit — iPhone 15",
    author: "CrashReport_iOS",  score: 923,  comments: 241, sentiment: "negative", sentimentScore: -0.91,
    createdAt: new Date(now - 3.5*h).toISOString(), flair: "Bug Report", topic: "bugs_crashes",     keywords: ["crash","iphone 15","penny's pursuit","ios"],          url:"#" },
  { id:"p4",  title: "Server issues during Arena finals — lost my Jade League position with no compensation",
    author: "PlantAce47",       score: 1100, comments: 312, sentiment: "negative", sentimentScore: -0.76,
    createdAt: new Date(now - 7*h).toISOString(),   flair: "Complaint",  topic: "bugs_crashes",     keywords: ["server","arena","jade league","compensation"],        url:"#" },
  { id:"p5",  title: "LEAKED: New plant looks like Volt Snap Dragon — electric themed event incoming!",
    author: "LeakHunter_PvZ",   score: 3200, comments: 524, sentiment: "positive", sentimentScore: 0.87,
    createdAt: new Date(now - 5*h).toISOString(),   flair: "Leak",       topic: "event_hype",       keywords: ["volt snap dragon","leak","electric","new plant"],     url:"#" },
  { id:"p6",  title: "Progress not saving after completing Thymed Event levels — lost 3 hours [Android]",
    author: "ProgressLost_99",  score: 756,  comments: 198, sentiment: "negative", sentimentScore: -0.88,
    createdAt: new Date(now - 8*h).toISOString(),   flair: "Bug Report", topic: "bugs_crashes",     keywords: ["progress","save","bug","android","thymed event"],     url:"#" },
  { id:"p7",  title: "Please fix the Piñata Party timer — it resets before I can finish",
    author: "TimerBug_PvZ",     score: 534,  comments: 144, sentiment: "negative", sentimentScore: -0.72,
    createdAt: new Date(now - 9*h).toISOString(),   flair: "Bug Report", topic: "bugs_crashes",     keywords: ["timer","piñata party","bug","reset"],                 url:"#" },
  { id:"p8",  title: "7-day Thymed Events are perfect length — just enough time to get all rewards",
    author: "CasualPlanter_Jo", score: 562,  comments: 78,  sentiment: "positive", sentimentScore: 0.72,
    createdAt: new Date(now - 9*h).toISOString(),   flair: "Feedback",   topic: "event_duration",   keywords: ["7 day","thymed event","time","casual"],               url:"#" },
  { id:"p9",  title: "FEEDBACK: Arena needs skill-based matchmaking, not just streak-based",
    author: "MatchmakingFix",   score: 678,  comments: 189, sentiment: "negative", sentimentScore: -0.65,
    createdAt: new Date(now - 10*h).toISOString(),  flair: "Feedback",   topic: "feedback",         keywords: ["matchmaking","skill","feedback","arena"],             url:"#" },
  { id:"p10", title: "Is the Seasonal Seed Bundle actually worth $9.99? Honest breakdown inside",
    author: "SeedFan_22",       score: 543,  comments: 89,  sentiment: "neutral",  sentimentScore: 0.12,
    createdAt: new Date(now - 11*h).toISOString(),  flair: "Discussion", topic: "event_value",      keywords: ["seed bundle","price","value","worth it"],             url:"#" },
  { id:"p11", title: "Daily challenge rewards nerfed again? Getting way less gems than last month",
    author: "GemGrinder88",     score: 731,  comments: 134, sentiment: "negative", sentimentScore: -0.68,
    createdAt: new Date(now - 14*h).toISOString(),  flair: "Feedback",   topic: "feedback",         keywords: ["daily challenge","gems","nerf","rewards"],            url:"#" },
  { id:"p12", title: "Finally maxed out my Peashooter to Mastery 200 — Thymed Events were key!",
    author: "VelocityViper",    score: 2100, comments: 445, sentiment: "positive", sentimentScore: 0.88,
    createdAt: new Date(now - 18*h).toISOString(),  flair: "Achievement",topic: "general",          keywords: ["mastery","milestone","peashooter","thymed event"],    url:"#" },
  { id:"p13", title: "Gem rewards bug — some players got 10x gems from Piñata Party, still not fixed",
    author: "BugReporter_X",    score: 658,  comments: 188, sentiment: "negative", sentimentScore: -0.79,
    createdAt: new Date(now - 1.5*d).toISOString(), flair: "Bug Report", topic: "bugs_crashes",     keywords: ["bug","gems","piñata party","exploit"],                url:"#" },
  { id:"p14", title: "Servers unstable again during Arena tournament hours — third time this month",
    author: "ServerWatcher",    score: 923,  comments: 241, sentiment: "negative", sentimentScore: -0.85,
    createdAt: new Date(now - 4*d).toISOString(),   flair: "Bug Report", topic: "bugs_crashes",     keywords: ["server","unstable","arena","tournament"],             url:"#" },
  { id:"p15", title: "SUGGESTION: Add plant replays so we can watch top Arena strategies",
    author: "FeatureReq_PvZ",   score: 445,  comments: 112, sentiment: "neutral",  sentimentScore: 0.15,
    createdAt: new Date(now - 2*d).toISOString(),   flair: "Feedback",   topic: "feedback",         keywords: ["replay","feature","suggestion","arena"],              url:"#" },
  { id:"p16", title: "Arena leaderboard not updating in real-time — showing stale ranks",
    author: "LeaderboardBug",   score: 489,  comments: 132, sentiment: "negative", sentimentScore: -0.70,
    createdAt: new Date(now - 2.5*d).toISOString(), flair: "Bug Report", topic: "bugs_crashes",     keywords: ["leaderboard","bug","real-time","stale"],              url:"#" },
  { id:"p17", title: "New Caulipower vs Witch Hazel — full comparison with gameplay footage",
    author: "PlantChecker_PvZ", score: 1560, comments: 198, sentiment: "positive", sentimentScore: 0.55,
    createdAt: new Date(now - 5*d).toISOString(),   flair: "Guide",      topic: "event_rewards",    keywords: ["caulipower","witch hazel","comparison","gameplay"],   url:"#" },
  { id:"p18", title: "Season Pass $4.99 — is it worth it vs free track?",
    author: "ValueHunter99",    score: 678,  comments: 143, sentiment: "neutral",  sentimentScore: 0.08,
    createdAt: new Date(now - 6*d).toISOString(),   flair: "Discussion", topic: "event_value",      keywords: ["season pass","price","free track","worth"],           url:"#" },
];

// 30-day sentiment trend
function generateSentimentTrend() {
  const data = [];
  for (let i = 29; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const basePos = 35 + Math.round(Math.sin(i / 5) * 8);
    const baseNeg = 28 + Math.round(Math.cos(i / 4) * 7);
    const pos = Math.max(10, basePos + Math.round((Math.random() - 0.5) * 10));
    const neg = Math.max(5,  baseNeg + Math.round((Math.random() - 0.5) * 10));
    const neu = Math.max(5,  60 - pos - neg);
    data.push({ date: format(date, "MMM d"), positive: pos, negative: neg, neutral: neu });
  }
  return data;
}
const SENTIMENT_TREND = generateSentimentTrend();

// keyword frequency
interface Keyword { kw: string; count: number; delta: number; sentiment: Sentiment }
const KEYWORDS: Keyword[] = [
  { kw: "crash",          count:  89, delta: 180, sentiment: "negative" },
  { kw: "server down",    count:  67, delta:  95, sentiment: "negative" },
  { kw: "progress lost",  count:  44, delta: 120, sentiment: "negative" },
  { kw: "bug",            count:  61, delta:  74, sentiment: "negative" },
  { kw: "feedback",       count:  78, delta:  31, sentiment: "neutral"  },
  { kw: "championship",   count: 134, delta:  42, sentiment: "positive" },
  { kw: "rewards",        count: 112, delta:  28, sentiment: "positive" },
  { kw: "event",          count: 201, delta:  67, sentiment: "positive" },
  { kw: "hype",           count:  63, delta:  88, sentiment: "positive" },
  { kw: "pay to win",     count:  48, delta:  52, sentiment: "negative" },
  { kw: "event pass",     count:  78, delta:  15, sentiment: "neutral"  },
  { kw: "reward car",     count:  52, delta:  22, sentiment: "positive" },
];

type SortBy = "score" | "comments" | "recent";
type ActiveTab = "feed" | "reviews" | "summary";

const SENT_COLOR: Record<Sentiment, { color: string; bg: string }> = {
  positive: { color: "var(--green)",     bg: "rgba(52,211,153,0.10)" },
  negative: { color: "var(--red-text)",  bg: "rgba(239,68,68,0.10)"  },
  neutral:  { color: "var(--text-3)",    bg: "rgba(255,255,255,0.05)" },
};

const CARD: React.CSSProperties = {
  background: "var(--surface-1)",
  border: "1px solid var(--border)",
  borderRadius: 10,
};

function daysBack(filter: TimeFilter) {
  if (filter === "today") return 1;
  if (filter === "7d")    return 7;
  return 30;
}

function fmtScore(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

const SentimentIcon = ({ s }: { s: Sentiment }) => {
  if (s === "positive") return <TrendingUp  style={{ width: 11, height: 11, color: "var(--green)"    }} />;
  if (s === "negative") return <TrendingDown style={{ width: 11, height: 11, color: "var(--red-text)" }} />;
  return <Minus style={{ width: 11, height: 11, color: "var(--text-3)" }} />;
};

// ── Main Component ─────────────────────────────────────────────────────────────
export function CommunityModule() {
  const { posts: livePosts, loading, error, fetchedAt, cached, refresh } = useReddit(50);
  const stReviews = useSTReviews();
  const { data: discord, loading: discordLoading } = useDiscord();
  const [activeTab, setActiveTab] = useState<ActiveTab>("feed");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("7d");
  const [sentFilter, setSentFilter] = useState<Sentiment | "all">("all");
  const [topicFilter, setTopicFilter] = useState<EventTopic | "all">("all");
  const [sortBy, setSortBy] = useState<SortBy>("score");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [postsPage, setPostsPage] = useState(0);
  const POSTS_PER_PAGE = 15;

  // Convert live API posts → enriched internal posts; fall back to mock on error
  const allPosts = useMemo<Post[]>(() => {
    if (livePosts.length > 0) return livePosts.map(fromRedditPost);
    if (!loading) return MOCK_POSTS; // fallback when API unavailable
    return [];
  }, [livePosts, loading]);

  const isLive = livePosts.length > 0;

  const cutoff = useMemo(() => {
    const now = Date.now(); // fresh on every filter change
    return new Date(now - daysBack(timeFilter) * d);
  }, [timeFilter]);

  const filteredPosts = useMemo(() => {
    setPostsPage(0); // reset to first page on filter change
    return allPosts.filter((p) => {
    if (new Date(p.createdAt) < cutoff) return false;
    if (sentFilter !== "all" && p.sentiment !== sentFilter) return false;
    if (topicFilter !== "all" && p.topic !== topicFilter) return false;
    return true;
  });
  }, [allPosts, cutoff, sentFilter, topicFilter]);

  const sortedPosts = useMemo(() => [...filteredPosts].sort((a, b) => {
    if (sortBy === "score")    return b.score - a.score;
    if (sortBy === "comments") return b.comments - a.comments;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // recent
  }), [filteredPosts, sortBy]);

  const sentimentCounts = useMemo(() => {
    const total = filteredPosts.length;
    const pos = filteredPosts.filter(p => p.sentiment === "positive").length;
    const neg = filteredPosts.filter(p => p.sentiment === "negative").length;
    const neu = filteredPosts.filter(p => p.sentiment === "neutral").length;
    return { total, pos, neg, neu,
      posPct: total ? Math.round(pos / total * 100) : 0,
      negPct: total ? Math.round(neg / total * 100) : 0,
      neuPct: total ? Math.round(neu / total * 100) : 0,
    };
  }, [filteredPosts]);

  const topicCounts = useMemo(() => {
    const map: Record<string, number> = {};
    filteredPosts.forEach(p => { map[p.topic] = (map[p.topic] ?? 0) + 1; });
    const PRIORITY: EventTopic[] = ["bugs_crashes", "feedback"];
    return Object.entries(map)
      .map(([topic, count]) => ({ topic: topic as EventTopic, count }))
      .sort((a, b) => {
        const pa = PRIORITY.indexOf(a.topic as EventTopic);
        const pb = PRIORITY.indexOf(b.topic as EventTopic);
        if (pa !== -1 && pb !== -1) return pa - pb;
        if (pa !== -1) return -1;
        if (pb !== -1) return 1;
        return b.count - a.count;
      });
  }, [filteredPosts]);

  const trendSlice = useMemo(() => {
    const days = daysBack(timeFilter);
    return SENTIMENT_TREND.slice(-days);
  }, [timeFilter]);

  const keywordsFiltered = useMemo(() =>
    isLive ? extractKeywords(filteredPosts) : KEYWORDS.sort((a, b) => b.count - a.count).slice(0, 10),
    [isLive, filteredPosts]
  );

  const btnStyle = (active: boolean): React.CSSProperties => ({
    padding: "4px 10px", borderRadius: 6, fontSize: "11px", fontWeight: active ? 600 : 400,
    background: active ? "var(--accent)" : "var(--surface-3)",
    border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
    color: active ? "#fff" : "var(--text-3)", cursor: "pointer", transition: "all 0.15s",
  });

  const sentBtnStyle = (s: Sentiment | "all", active: boolean): React.CSSProperties => ({
    padding: "3px 9px", borderRadius: 5, fontSize: "11px", fontWeight: active ? 600 : 400, cursor: "pointer",
    background: active ? (s === "all" ? "var(--surface-3)" : SENT_COLOR[s as Sentiment].bg) : "transparent",
    border: `1px solid ${active ? "var(--border-strong)" : "var(--border)"}`,
    color: s === "all" ? "var(--text-2)" : (active ? SENT_COLOR[s as Sentiment].color : "var(--text-3)"),
    transition: "all 0.15s",
  });

  const tooltipStyle: React.CSSProperties = {
    background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8,
    fontSize: "11px", color: "var(--text-1)", padding: "6px 10px",
  };

  return (
    <DashboardLayout title="Community" subtitle="r/PlantsVSZombies · community intelligence">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── Community Links ── */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {([
            { label: "Reddit", href: "https://www.reddit.com/r/PlantsVSZombies/", color: "#FF4500" },
            { label: "Discord", href: "https://discord.gg/plantsvszombies", color: "#5865F2" },
            { label: "X / Twitter", href: "https://x.com/PlantsvsZombies", color: "#1DA1F2" },
            { label: "Instagram", href: "https://www.instagram.com/officialpvz/", color: "#E1306C" },
          ]).map(({ label, href, color }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "5px 12px", borderRadius: 6, fontSize: "11px", fontWeight: 600,
              background: "var(--surface-2)", border: "1px solid var(--border)",
              color: "var(--text-2)", textDecoration: "none", transition: "border-color 0.15s",
            }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = color)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
            >
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
              {label}
              <ExternalLink style={{ width: 10, height: 10, color: "var(--text-3)" }} />
            </a>
          ))}

          {/* Discord stats pill */}
          {discord && !discordLoading && (
            <div style={{
              marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8,
              padding: "5px 12px", borderRadius: 6, fontSize: "11px",
              background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text-2)",
            }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#5865F2", flexShrink: 0 }} />
              <span style={{ fontWeight: 600 }}>{discord.guildName}</span>
              <span style={{ color: "var(--text-3)" }}>·</span>
              <span style={{ color: "#43B581" }}>● {discord.onlineCount.toLocaleString()} online</span>
              <span style={{ color: "var(--text-3)" }}>·</span>
              <span>{discord.memberCount.toLocaleString()} members</span>
            </div>
          )}
        </div>

        {/* ── Top bar ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, background: "var(--surface-2)", padding: 3, borderRadius: 8, border: "1px solid var(--border)" }}>
            {([["feed","Feed"],["reviews","App Reviews"],["summary","Summary"]] as [ActiveTab,string][]).map(([tab, label]) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                padding: "4px 14px", borderRadius: 6, fontSize: "12px", fontWeight: activeTab === tab ? 600 : 400,
                background: activeTab === tab ? "var(--surface-1)" : "transparent",
                border: `1px solid ${activeTab === tab ? "var(--border)" : "transparent"}`,
                color: activeTab === tab ? "var(--text-1)" : "var(--text-3)", cursor: "pointer",
              }}>{label}</button>
            ))}
          </div>
          <div style={{ width: 1, height: 20, background: "var(--border)" }} />
          {/* Time + Sentiment filters — Feed only */}
          {activeTab === "feed" && (<>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Period</span>
            {(["today", "7d", "30d"] as TimeFilter[]).map((t) => (
              <button key={t} style={btnStyle(timeFilter === t)} onClick={() => setTimeFilter(t)}>
                {t === "today" ? "Today" : t === "7d" ? "7 days" : "30 days"}
              </button>
            ))}
          </div>
          <div style={{ width: 1, height: 20, background: "var(--border)" }} />
          {/* Sentiment filter */}
          <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Sentiment</span>
            {(["all", "positive", "neutral", "negative"] as (Sentiment | "all")[]).map((s) => (
              <button key={s} style={sentBtnStyle(s, sentFilter === s)} onClick={() => setSentFilter(s)}>
                {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          </>)}
          {/* Sort (feed only) */}
          {activeTab === "feed" && (
            <>
              <div style={{ width: 1, height: 20, background: "var(--border)" }} />
              <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Sort</span>
                {([["score","↑ Upvotes"],["comments","💬 Comments"],["recent","🕒 Recent"]] as [SortBy,string][]).map(([s,label]) => (
                  <button key={s} style={btnStyle(sortBy === s)} onClick={() => setSortBy(s)}>{label}</button>
                ))}
              </div>
            </>
          )}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            {loading ? (
              <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
            ) : isLive ? (
              <Wifi style={{ width: 11, height: 11, color: "var(--green)" }} />
            ) : (
              <WifiOff style={{ width: 11, height: 11, color: "var(--amber)" }} />
            )}
            <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
              r/PlantsVSZombies ·{" "}
              {loading ? "fetching…" : isLive
                ? `live${cached ? " (cached)" : ""} · ${fetchedAt ? formatDistanceToNow(new Date(fetchedAt), { addSuffix: true }) : ""}`
                : "mock data"}
            </span>
            <button
              onClick={refresh}
              disabled={loading}
              title="Refresh posts from Reddit"
              style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "4px 10px", borderRadius: 6, cursor: loading ? "not-allowed" : "pointer",
                background: "var(--surface-2)", border: "1px solid var(--border)",
                color: loading ? "var(--text-3)" : "var(--text-2)", fontSize: "11px", fontWeight: 500,
                opacity: loading ? 0.5 : 1, transition: "opacity 0.15s",
              }}>
              <RefreshCw style={{ width: 10, height: 10, animation: loading ? "spin 1s linear infinite" : "none" }} />
              Refresh
            </button>
            {error && (
              <span style={{ fontSize: "10px", color: "var(--amber)", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={error}>
                ⚠ {error}
              </span>
            )}
          </div>
        </div>

        {/* ── Sentiment overview cards (Reddit feed + summary only) ── */}
        {activeTab !== "reviews" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            {[
              { label: "Total Posts",  value: sentimentCounts.total, sub: `in ${timeFilter === "today" ? "last 24h" : timeFilter}`, color: "var(--accent)", badge: null },
              { label: "Positive",     value: sentimentCounts.pos,   sub: `${sentimentCounts.posPct}% of posts`, color: "var(--green)",    badge: "positive" as Sentiment },
              { label: "Neutral",      value: sentimentCounts.neu,   sub: `${sentimentCounts.neuPct}% of posts`, color: "var(--text-3)",   badge: "neutral"  as Sentiment },
              { label: "Negative",     value: sentimentCounts.neg,   sub: `${sentimentCounts.negPct}% of posts`, color: "var(--red-text)", badge: "negative" as Sentiment },
            ].map((c) => (
              <div key={c.label} style={{
                ...CARD, padding: "12px 16px", cursor: c.badge ? "pointer" : "default",
                borderColor: sentFilter === c.badge ? c.color : "var(--border)",
                transition: "border-color 0.15s",
              }}
                onClick={() => c.badge && setSentFilter(sentFilter === c.badge ? "all" : c.badge)}
              >
                <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{c.label}</p>
                <p style={{ fontSize: "24px", fontWeight: 700, color: c.color, letterSpacing: "-0.02em" }}>{c.value}</p>
                <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 2 }}>{c.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Tab content ── */}
        {activeTab === "reviews" ? (
          <ReviewsTab stReviews={stReviews} />
        ) : activeTab === "summary" ? (
          <SummaryTab posts={filteredPosts} topicCounts={topicCounts} sentimentCounts={sentimentCounts} stReviews={stReviews} timeFilter={timeFilter} />
        ) : (
          <>
          {/* Posts feed + sidebar grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 }}>
          {/* Posts feed */}
          <div style={{ ...CARD, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)" }}>
                Top Posts · {filteredPosts.length} found
              </p>
              <div style={{ display: "flex", gap: 5 }}>
                {(["all", ...Object.keys(TOPIC_LABELS)] as (EventTopic | "all")[])
                  .filter(t => t === "all" || topicCounts.some(tc => tc.topic === t))
                  .slice(0, 5)
                  .map((t) => (
                    <button key={t} onClick={() => setTopicFilter(t)} style={{
                      padding: "2px 7px", borderRadius: 4, fontSize: "10px", cursor: "pointer",
                      background: topicFilter === t
                        ? (t === "all" ? "var(--surface-3)" : `${TOPIC_COLORS[t as EventTopic]}22`)
                        : "transparent",
                      border: `1px solid ${topicFilter === t
                        ? (t === "all" ? "var(--border-strong)" : TOPIC_COLORS[t as EventTopic])
                        : "var(--border)"}`,
                      color: topicFilter === t
                        ? (t === "all" ? "var(--text-2)" : TOPIC_COLORS[t as EventTopic])
                        : "var(--text-3)",
                    }}>
                      {t === "all" ? "All" : TOPIC_LABELS[t as EventTopic]}
                    </button>
                  ))}
              </div>
            </div>

            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[1,2,3,4,5].map((i) => (
                  <div key={i} style={{ height: 52, borderRadius: 8, background: "var(--surface-2)", animation: "pulse 1.5s ease-in-out infinite", opacity: 0.6 + i * 0.05 }} />
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              <div style={{ padding: "30px 0", textAlign: "center" }}>
                <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No posts match current filters</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {sortedPosts.slice(postsPage * POSTS_PER_PAGE, (postsPage + 1) * POSTS_PER_PAGE).map((post) => {
                  const sc = SENT_COLOR[post.sentiment];
                  const isExp = expanded === post.id;
                  return (
                    <div key={post.id}
                      onClick={() => setExpanded(isExp ? null : post.id)}
                      style={{
                        padding: "10px 12px", borderRadius: 8, cursor: "pointer", transition: "background 0.1s",
                        background: isExp ? "var(--surface-2)" : "transparent",
                        border: `1px solid ${isExp ? "var(--border)" : "transparent"}`,
                      }}
                      onMouseEnter={(e) => { if (!isExp) (e.currentTarget as HTMLElement).style.background = "var(--surface-hover)"; }}
                      onMouseLeave={(e) => { if (!isExp) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                    >
                      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                        {/* Score */}
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, flexShrink: 0, paddingTop: 1 }}>
                          <ArrowUp style={{ width: 12, height: 12, color: "var(--text-3)" }} />
                          <span style={{ fontSize: "10px", fontFamily: "monospace", color: "var(--text-2)" }}>{fmtScore(post.score)}</span>
                        </div>
                        {/* Content */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-1)", lineHeight: 1.4,
                            overflow: "hidden", display: "-webkit-box", WebkitLineClamp: isExp ? undefined : 2, WebkitBoxOrient: "vertical" as const }}>
                            {post.title}
                          </p>
                          <div style={{ display: "flex", gap: 6, marginTop: 5, flexWrap: "wrap", alignItems: "center" }}>
                            <span style={{ fontSize: "9px", padding: "1px 6px", borderRadius: 3, background: `${TOPIC_COLORS[post.topic]}18`, border: `1px solid ${TOPIC_COLORS[post.topic]}50`, color: TOPIC_COLORS[post.topic] }}>
                              {TOPIC_LABELS[post.topic]}
                            </span>
                            <span style={{ fontSize: "9px", padding: "1px 6px", borderRadius: 3, background: sc.bg, color: sc.color, display: "flex", alignItems: "center", gap: 3 }}>
                              <SentimentIcon s={post.sentiment} />
                              {post.sentiment}
                            </span>
                            <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                            </span>
                            <span style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 3 }}>
                              <MessageSquare style={{ width: 10, height: 10 }} />{post.comments}
                            </span>
                          </div>
                          {isExp && (
                            <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
                              {post.keywords.map((kw) => (
                                <span key={kw} style={{ fontSize: "9px", padding: "1px 6px", borderRadius: 3, background: "var(--surface-3)", border: "1px solid var(--border)", color: "var(--text-3)" }}>
                                  #{kw}
                                </span>
                              ))}
                              <a href={post.url} target="_blank" rel="noreferrer" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
                                <ExternalLink style={{ width: 10, height: 10 }} /> View on Reddit
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Pagination */}
                {sortedPosts.length > POSTS_PER_PAGE && (() => {
                  const totalPages = Math.ceil(sortedPosts.length / POSTS_PER_PAGE);
                  return (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 10, borderTop: "1px solid var(--border)", marginTop: 6 }}>
                      <span style={{ fontSize: "10px", color: "var(--text-3)" }}>
                        {postsPage * POSTS_PER_PAGE + 1}–{Math.min((postsPage + 1) * POSTS_PER_PAGE, sortedPosts.length)} of {sortedPosts.length}
                      </span>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); setPostsPage(p => Math.max(0, p - 1)); }}
                          disabled={postsPage === 0}
                          style={{ padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: postsPage === 0 ? "default" : "pointer",
                            background: "var(--surface-2)", border: "1px solid var(--border)",
                            color: postsPage === 0 ? "var(--text-4)" : "var(--text-2)", opacity: postsPage === 0 ? 0.4 : 1 }}>
                          ← Prev
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => {
                          // Show: first, last, current ±1, and ellipsis gaps
                          if (totalPages <= 7 || i === 0 || i === totalPages - 1 ||
                              Math.abs(i - postsPage) <= 1) {
                            return (
                              <button key={i}
                                onClick={(e) => { e.stopPropagation(); setPostsPage(i); }}
                                style={{ padding: "3px 8px", borderRadius: 5, fontSize: "11px", cursor: "pointer", minWidth: 28,
                                  background: postsPage === i ? "var(--accent)" : "var(--surface-2)",
                                  border: `1px solid ${postsPage === i ? "var(--accent)" : "var(--border)"}`,
                                  color: postsPage === i ? "#fff" : "var(--text-2)" }}>
                                {i + 1}
                              </button>
                            );
                          }
                          if (i === 1 && postsPage > 3) return <span key={i} style={{ fontSize: "11px", color: "var(--text-3)", alignSelf: "center" }}>…</span>;
                          if (i === totalPages - 2 && postsPage < totalPages - 4) return <span key={i} style={{ fontSize: "11px", color: "var(--text-3)", alignSelf: "center" }}>…</span>;
                          return null;
                        })}
                        <button
                          onClick={(e) => { e.stopPropagation(); setPostsPage(p => Math.min(totalPages - 1, p + 1)); }}
                          disabled={postsPage === totalPages - 1}
                          style={{ padding: "3px 10px", borderRadius: 5, fontSize: "11px", cursor: postsPage === totalPages - 1 ? "default" : "pointer",
                            background: "var(--surface-2)", border: "1px solid var(--border)",
                            color: postsPage === totalPages - 1 ? "var(--text-4)" : "var(--text-2)", opacity: postsPage === totalPages - 1 ? 0.4 : 1 }}>
                          Next →
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Sentiment trend chart */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ ...CARD, padding: 16 }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
                Sentiment Trend · {timeFilter === "today" ? "24h" : timeFilter}
              </p>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={trendSlice} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false}
                    interval={Math.max(1, Math.floor(trendSlice.length / 6) - 1)} />
                  <YAxis tick={{ fontSize: 9, fill: "var(--text-3)" }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="positive" stroke="#34d399" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="neutral"  stroke="#64748b" dot={false} strokeWidth={1.5} strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="negative" stroke="#ef4444" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 6 }}>
                {[["positive","#34d399"],["neutral","#64748b"],["negative","#ef4444"]].map(([l,c]) => (
                  <span key={l} style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{ width: 10, height: 2, background: c, display: "inline-block", borderRadius: 1 }} />
                    {l}
                  </span>
                ))}
              </div>
            </div>

            {/* Topic cluster donut */}
            <div style={{ ...CARD, padding: 16 }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
                Event Topic Clusters
              </p>
              {topicCounts.length === 0 ? (
                <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>No data for selected period</p>
              ) : (
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <ResponsiveContainer width={100} height={100}>
                    <PieChart>
                      <Pie data={topicCounts} dataKey="count" nameKey="topic" cx="50%" cy="50%"
                        innerRadius={28} outerRadius={46} paddingAngle={2} strokeWidth={0}>
                        {topicCounts.map((entry) => (
                          <Cell key={entry.topic} fill={TOPIC_COLORS[entry.topic]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                    {topicCounts.map(({ topic, count }) => (
                      <div key={topic} style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}
                        onClick={() => setTopicFilter(topicFilter === topic ? "all" : topic)}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: TOPIC_COLORS[topic], flexShrink: 0 }} />
                        <span style={{ fontSize: "10px", color: topicFilter === topic ? "var(--text-1)" : "var(--text-3)", flex: 1 }}>{TOPIC_LABELS[topic]}</span>
                        <span style={{ fontSize: "10px", fontWeight: 600, color: TOPIC_COLORS[topic] }}>{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

          {/* ── Keywords ── */}
          <div style={{ ...CARD, padding: 16 }}>
            <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
              Trending Keywords
              <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>by mention volume · delta vs prior period</span>
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {keywordsFiltered.map((kw) => {
                const sc = SENT_COLOR[kw.sentiment];
                const isHot = kw.delta > 60;
                return (
                  <div key={kw.kw} style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "6px 10px", borderRadius: 7,
                    background: sc.bg, border: `1px solid ${sc.color}30`,
                  }}>
                    {isHot && <Flame style={{ width: 10, height: 10, color: "#f97316" }} />}
                    <span style={{ fontSize: "11px", fontWeight: 600, color: sc.color }}>{kw.kw}</span>
                    <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{kw.count}</span>
                    <span style={{ fontSize: "10px", fontWeight: 500, color: kw.delta > 0 ? "var(--green)" : "var(--red-text)" }}>
                      {kw.delta > 0 ? "↑" : "↓"}{Math.abs(kw.delta)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          </>
        )}

      </div>
    </DashboardLayout>
  );
}

// ── SummaryTab ─────────────────────────────────────────────────────────────────
const RATING_COLORS: Record<number, string> = { 1: "#EF4444", 2: "#F97316", 3: "#F59E0B", 4: "#34D399", 5: "#10B981" };

interface SummaryTabProps {
  posts: Post[];
  topicCounts: { topic: EventTopic; count: number }[];
  sentimentCounts: { total: number; pos: number; neu: number; neg: number; posPct: number; neuPct: number; negPct: number };
  stReviews: ReturnType<typeof useSTReviews>;
  timeFilter: TimeFilter;
}

function SummaryTab({ posts, topicCounts, sentimentCounts, stReviews }: SummaryTabProps) {
  const reviews      = stReviews.data?.reviews ?? [];
  const reviewStats  = stReviews.data?.stats;
  const topNegReviews = useMemo(() =>
    reviews.filter(r => r.sentiment === "unhappy" || r.tags.includes("performance_and_bugs"))
      .sort((a, b) => b.rating - a.rating === 0 ? new Date(b.date).getTime() - new Date(a.date).getTime() : a.rating - b.rating)
      .slice(0, 4),
    [reviews]);

  const attentionPosts = useMemo(() =>
    posts
      .filter((p) => p.sentiment === "negative" || p.topic === "bugs_crashes")
      .sort((a, b) => b.score - a.score)
      .slice(0, 6),
    [posts]);

  const topByTopic = useMemo(() => {
    const map = new Map<EventTopic, Post>();
    for (const p of posts) {
      const cur = map.get(p.topic);
      if (!cur || p.score > cur.score) map.set(p.topic, p);
    }
    return map;
  }, [posts]);

  const negPct = sentimentCounts.negPct;
  // negMoreThanPos: true when there are at least 2 negative posts and neg count exceeds positive
  const negMoreThanPos = sentimentCounts.neg >= 2 && sentimentCounts.neg > sentimentCounts.pos;
  const healthColor = negPct > 50 ? "var(--red-text)"
    : negPct > 30 ? "var(--amber)"
    : negMoreThanPos ? "var(--amber)"
    : "var(--green)";
  const healthLabel = negPct > 50 ? "⚠ High Negativity"
    : negPct > 30 ? "△ Moderate Concerns"
    : negMoreThanPos ? "△ Mixed Sentiment"
    : "✓ Generally Positive";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

      {/* Community health banner */}
      <div style={{ ...CARD, padding: "12px 16px", borderColor: healthColor, display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: "18px" }}>{negPct > 50 ? "🔴" : (negPct > 30 || negMoreThanPos) ? "🟡" : "🟢"}</span>
        <div>
          <p style={{ fontSize: "12px", fontWeight: 700, color: healthColor }}>{healthLabel}</p>
          <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>
            {sentimentCounts.total} posts in period · {negPct}% negative · {sentimentCounts.posPct}% positive
          </p>
        </div>
      </div>

      {/* Attention required */}
      {attentionPosts.length > 0 && (
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 10 }}>
            🚨 Requires Attention
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>negative sentiment or bug reports, sorted by upvotes</span>
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {attentionPosts.map((post) => {
              const sc = SENT_COLOR[post.sentiment];
              return (
                <div key={post.id} style={{ padding: "10px 12px", borderRadius: 8, background: "var(--surface-2)", border: `1px solid ${TOPIC_COLORS[post.topic]}30` }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, flexShrink: 0 }}>
                      <ArrowUp style={{ width: 11, height: 11, color: "var(--text-3)" }} />
                      <span style={{ fontSize: "10px", fontFamily: "monospace", color: "var(--text-2)" }}>{fmtScore(post.score)}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-1)", lineHeight: 1.4 }}>{post.title}</p>
                      <div style={{ display: "flex", gap: 6, marginTop: 5, flexWrap: "wrap", alignItems: "center" }}>
                        <span style={{ fontSize: "9px", padding: "1px 6px", borderRadius: 3, background: `${TOPIC_COLORS[post.topic]}18`, border: `1px solid ${TOPIC_COLORS[post.topic]}50`, color: TOPIC_COLORS[post.topic] }}>
                          {TOPIC_LABELS[post.topic]}
                        </span>
                        <span style={{ fontSize: "9px", padding: "1px 6px", borderRadius: 3, background: sc.bg, color: sc.color, display: "flex", alignItems: "center", gap: 3 }}>
                          <SentimentIcon s={post.sentiment} />{post.sentiment}
                        </span>
                        <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
                        <span style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 3 }}>
                          <MessageSquare style={{ width: 10, height: 10 }} />{post.comments}
                        </span>
                        <a href={post.url} target="_blank" rel="noreferrer" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 3, fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>
                          <ExternalLink style={{ width: 10, height: 10 }} /> View
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Topic breakdown */}
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 10 }}>📊 Topics Breakdown</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {topicCounts.map(({ topic, count }) => {
            const topPost = topByTopic.get(topic);
            const pct = sentimentCounts.total > 0 ? Math.round((count / sentimentCounts.total) * 100) : 0;
            return (
              <div key={topic} style={{ padding: "8px 10px", borderRadius: 8, background: "var(--surface-2)", border: `1px solid ${TOPIC_COLORS[topic]}20` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: topPost ? 5 : 0 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: TOPIC_COLORS[topic], flexShrink: 0 }} />
                  <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-1)", flex: 1 }}>{TOPIC_LABELS[topic]}</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{count} posts</span>
                  <div style={{ width: 80, height: 4, borderRadius: 2, background: "var(--surface-3)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: TOPIC_COLORS[topic], borderRadius: 2 }} />
                  </div>
                  <span style={{ fontSize: "10px", fontWeight: 600, color: TOPIC_COLORS[topic], minWidth: 28, textAlign: "right" }}>{pct}%</span>
                </div>
                {topPost && (
                  <p style={{ fontSize: "10px", color: "var(--text-3)", marginLeft: 16, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    Top: <span style={{ color: "var(--text-2)" }}>{topPost.title}</span>
                  </p>
                )}
              </div>
            );
          })}
          {topicCounts.length === 0 && (
            <p style={{ fontSize: "11px", color: "var(--text-3)", textAlign: "center", padding: "16px 0" }}>No posts in this period</p>
          )}
        </div>
      </div>

      {/* Notable posts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[
          { label: "🏆 Most Upvoted",    post: [...posts].sort((a, b) => b.score - a.score)[0] },
          { label: "💬 Most Discussed",  post: [...posts].sort((a, b) => b.comments - a.comments)[0] },
          { label: "🔥 Bugs & Crashes",  post: posts.filter(p => p.topic === "bugs_crashes").sort((a, b) => b.score - a.score)[0] },
        ].map(({ label, post }) => post ? (
          <div key={label} style={{ ...CARD, padding: 12 }}>
            <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, marginBottom: 8 }}>{label}</p>
            <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-1)", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" as const }}>
              {post.title}
            </p>
            <div style={{ display: "flex", gap: 6, marginTop: 8, alignItems: "center" }}>
              <span style={{ fontSize: "10px", color: "var(--text-2)", fontFamily: "monospace" }}>↑ {fmtScore(post.score)}</span>
              <span style={{ fontSize: "10px", color: "var(--text-3)" }}>·</span>
              <span style={{ fontSize: "10px", color: "var(--text-3)", display: "flex", alignItems: "center", gap: 3 }}><MessageSquare style={{ width: 9, height: 9 }} />{post.comments}</span>
              <a href={post.url} target="_blank" rel="noreferrer" style={{ marginLeft: "auto", fontSize: "10px", color: "var(--accent)", textDecoration: "none", display: "flex", alignItems: "center", gap: 3 }}>
                <ExternalLink style={{ width: 9, height: 9 }} /> View
              </a>
            </div>
          </div>
        ) : null)}
      </div>

      {/* ── Store Reviews Summary ── */}
      {reviewStats && reviewStats.total > 0 && (
        <div style={{ ...CARD, padding: 16 }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
            📱 App Store Reviews Summary
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 400, marginLeft: 8 }}>iOS + Android · Sensor Tower</span>
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
            {[
              { label: "Avg Rating",  value: `${reviewStats.avgRating.toFixed(1)} ★`, color: "var(--amber)" },
              { label: "Happy",       value: `${reviewStats.total > 0 ? Math.round(reviewStats.happy   / reviewStats.total * 100) : 0}%`, color: "var(--green)"    },
              { label: "Neutral",     value: `${reviewStats.total > 0 ? Math.round(reviewStats.neutral / reviewStats.total * 100) : 0}%`, color: "var(--text-3)"   },
              { label: "Unhappy",     value: `${reviewStats.total > 0 ? Math.round(reviewStats.unhappy / reviewStats.total * 100) : 0}%`, color: "var(--red-text)" },
            ].map(c => (
              <div key={c.label} style={{ background: "var(--surface-2)", borderRadius: 8, padding: "8px 12px" }}>
                <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{c.label}</p>
                <p style={{ fontSize: "18px", fontWeight: 700, color: c.color, letterSpacing: "-0.02em" }}>{c.value}</p>
              </div>
            ))}
          </div>
          {topNegReviews.length > 0 && (
            <>
              <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-3)", marginBottom: 8 }}>🔴 Critical Reviews Requiring Attention</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {topNegReviews.map(r => (
                  <div key={r.id} style={{ background: "var(--surface-2)", borderRadius: 8, padding: "8px 12px", display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <span style={{ fontSize: "13px", color: RATING_COLORS[r.rating], flexShrink: 0 }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "11px", color: "var(--text-2)", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const }}>{r.content}</p>
                      <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{r.platform === "ios" ? "🍎" : "🤖"} {r.country} · {new Date(r.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

    </div>
  );
}

// ── ReviewsTab ─────────────────────────────────────────────────────────────────
const SENT_MAP: Record<string, { label: string; color: string; bg: string }> = {
  happy:   { label: "Happy",   color: "var(--green)",     bg: "rgba(52,211,153,0.12)"  },
  unhappy: { label: "Unhappy", color: "var(--red-text)",  bg: "rgba(239,68,68,0.12)"   },
  neutral: { label: "Neutral", color: "var(--text-3)",    bg: "rgba(255,255,255,0.06)" },
};
const TAG_LABELS: Record<string, string> = {
  performance_and_bugs: "Bugs & Perf",
  service:              "Service",
  game_progression:     "Progression",
  design:               "Design",
};

function ReviewsTab({ stReviews }: { stReviews: ReturnType<typeof useSTReviews> }) {
  const [platform,  setPlatform]  = useState<"both" | "ios" | "android">("both");
  const [period,    setPeriod]    = useState<"all" | "7d" | "30d" | "90d">("all");
  const [ratingF,   setRatingF]   = useState<number | null>(null);
  const [sentF,     setSentF]     = useState<"all" | "happy" | "unhappy" | "neutral">("all");
  const [tagF,      setTagF]      = useState<string | null>(null);
  const [search,    setSearch]    = useState("");
  const [sortRev,   setSortRev]   = useState<"recent" | "rating_high" | "rating_low">("recent");

  const { data, loading, error, refresh } = stReviews;

  // Anchor cutoff to max review date (not system clock — reviews may be 1-2 years old)
  const maxReviewDate = useMemo(() => {
    const reviews = data?.reviews ?? [];
    if (reviews.length === 0) return new Date();
    return new Date(Math.max(...reviews.map(r => new Date(r.date).getTime())));
  }, [data]);

  const cutoff = useMemo(() => {
    if (period === "all") return new Date(0); // epoch — show all
    const d = new Date(maxReviewDate);
    d.setDate(d.getDate() - (period === "7d" ? 7 : period === "30d" ? 30 : 90));
    return d;
  }, [period, maxReviewDate]);

  const filtered = useMemo<STReview[]>(() => {
    const reviews = data?.reviews ?? [];
    return reviews.filter((r) => {
      if (platform !== "both" && r.platform !== platform) return false;
      if (new Date(r.date) < cutoff) return false;
      if (ratingF !== null && r.rating !== ratingF) return false;
      if (sentF !== "all" && r.sentiment !== sentF) return false;
      if (tagF && !r.tags.includes(tagF)) return false;
      if (search && !r.content.toLowerCase().includes(search.toLowerCase()) && !(r.title ?? "").toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => {
      if (sortRev === "rating_high") return b.rating - a.rating;
      if (sortRev === "rating_low")  return a.rating - b.rating;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [data, platform, cutoff, ratingF, sentF, tagF, search, sortRev]);

  // Compute stats from filtered array so they're always accurate
  const stats = useMemo(() => {
    if (filtered.length === 0) return null;
    const happy   = filtered.filter(r => r.sentiment === "happy").length;
    const unhappy = filtered.filter(r => r.sentiment === "unhappy").length;
    const neutral = filtered.filter(r => r.sentiment === "neutral").length;
    const total   = filtered.length;
    const ratingBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const tagBreakdown: Record<string, number> = {};
    let ratingSum = 0;
    for (const r of filtered) {
      ratingBreakdown[r.rating] = (ratingBreakdown[r.rating] ?? 0) + 1;
      ratingSum += r.rating;
      for (const t of r.tags) tagBreakdown[t] = (tagBreakdown[t] ?? 0) + 1;
    }
    return { total, happy, unhappy, neutral, ratingBreakdown, tagBreakdown, avgRating: Math.round(ratingSum / total * 10) / 10 };
  }, [filtered]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

      {/* Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {/* Platform */}
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Platform</span>
          {([["both","Both"],["ios","iOS"],["android","Android"]] as const).map(([p, l]) => (
            <button key={p} style={reviewBtnStyle(platform === p)} onClick={() => setPlatform(p)}>{l}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 16, background: "var(--border)" }} />
        {/* Period */}
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Period</span>
          {([["all","All time"],["7d","7 days"],["30d","30 days"],["90d","90 days"]] as const).map(([p, l]) => (
            <button key={p} style={reviewBtnStyle(period === p)} onClick={() => setPeriod(p)}>{l}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 16, background: "var(--border)" }} />
        {/* Rating */}
        <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Rating</span>
          <button style={reviewBtnStyle(ratingF === null)} onClick={() => setRatingF(null)}>All</button>
          {[1,2,3,4,5].map(r => (
            <button key={r} style={{ ...reviewBtnStyle(ratingF === r), color: ratingF === r ? RATING_COLORS[r] : "var(--text-3)" }}
              onClick={() => setRatingF(ratingF === r ? null : r)}>{"★".repeat(r)}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 16, background: "var(--border)" }} />
        {/* Sentiment */}
        <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Sentiment</span>
          {([["all","All"],["happy","Happy"],["neutral","Neutral"],["unhappy","Unhappy"]] as const).map(([s, l]) => (
            <button key={s} style={reviewBtnStyle(sentF === s)} onClick={() => setSentF(s)}>{l}</button>
          ))}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="text" placeholder="Search reviews…" value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "4px 10px", borderRadius: 6, fontSize: "11px", background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text-1)", outline: "none", width: 160 }}
          />
          <button onClick={refresh} style={{ ...reviewBtnStyle(false), display: "flex", alignItems: "center", gap: 4 }}>
            <RefreshCw style={{ width: 10, height: 10 }} /> Refresh
          </button>
        </div>
      </div>

      {/* Tag chips + Sort */}
      {/* Data note */}
      {data && (
        <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: -6 }}>
          ℹ Showing the latest {data.reviews.length} reviews fetched from Sensor Tower · Period filter applies to fetched data only — older reviews require a higher API limit on your plan.
        </p>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Tags</span>
        <button style={reviewBtnStyle(tagF === null)} onClick={() => setTagF(null)}>All</button>
        {Object.entries(TAG_LABELS).map(([k, l]) => (
          <button key={k} style={reviewBtnStyle(tagF === k)} onClick={() => setTagF(tagF === k ? null : k)}>{l}</button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: 4, alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Sort</span>
          {([["recent","Recent"],["rating_high","★ High"],["rating_low","★ Low"]] as const).map(([s, l]) => (
            <button key={s} style={reviewBtnStyle(sortRev === s)} onClick={() => setSortRev(s)}>{l}</button>
          ))}
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
          <div style={{ ...CARD, padding: "10px 14px" }}>
            <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Total Reviews</p>
            <p style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.02em" }}>{filtered.length}</p>
            <p style={{ fontSize: "10px", color: "var(--text-3)" }}>matching filters</p>
          </div>
          <div style={{ ...CARD, padding: "10px 14px" }}>
            <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Avg Rating</p>
            <p style={{ fontSize: "22px", fontWeight: 700, color: "var(--amber)", letterSpacing: "-0.02em" }}>{stats.avgRating.toFixed(1)} ★</p>
            <p style={{ fontSize: "10px", color: "var(--text-3)" }}>from {stats.total} reviews</p>
          </div>
          {(["happy","neutral","unhappy"] as const).map(s => (
            <div key={s} style={{ ...CARD, padding: "10px 14px" }}>
              <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{SENT_MAP[s].label}</p>
              <p style={{ fontSize: "22px", fontWeight: 700, color: SENT_MAP[s].color, letterSpacing: "-0.02em" }}>
                {stats.total > 0 ? Math.round(stats[s as "happy"|"unhappy"|"neutral"] / stats.total * 100) : 0}%
              </p>
              <p style={{ fontSize: "10px", color: "var(--text-3)" }}>{stats[s as "happy"|"unhappy"|"neutral"]} reviews</p>
            </div>
          ))}
        </div>
      )}

      {/* Rating distribution */}
      {stats && (
        <div style={{ ...CARD, padding: "12px 16px" }}>
          <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-2)", marginBottom: 10 }}>Rating Distribution</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {[5,4,3,2,1].map(r => {
              const count = stats.ratingBreakdown[r] ?? 0;
              const pct = stats.total > 0 ? Math.round(count / stats.total * 100) : 0;
              return (
                <div key={r} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: "11px", color: RATING_COLORS[r], width: 28, flexShrink: 0 }}>{"★".repeat(r)}</span>
                  <div style={{ flex: 1, height: 6, borderRadius: 3, background: "var(--surface-3)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: RATING_COLORS[r], borderRadius: 3, transition: "width 0.4s ease" }} />
                  </div>
                  <span style={{ fontSize: "10px", color: "var(--text-3)", width: 28, textAlign: "right" }}>{pct}%</span>
                  <span style={{ fontSize: "10px", color: "var(--text-3)", width: 28, textAlign: "right" }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review cards */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1,2,3,4,5].map(i => (
            <div key={i} style={{ height: 80, borderRadius: 8, background: "var(--surface-2)", animation: "pulse 1.5s ease-in-out infinite" }} />
          ))}
        </div>
      ) : error ? (
        <div style={{ ...CARD, padding: 20, textAlign: "center" }}>
          <p style={{ fontSize: "12px", color: "var(--amber)" }}>⚠ {error}</p>
          <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 4 }}>Sensor Tower API connection required</p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ ...CARD, padding: 30, textAlign: "center" }}>
          {(data?.reviews.length ?? 0) === 0 ? (
            <>
              <p style={{ fontSize: "12px", color: "var(--amber)" }}>⚠ No reviews loaded from Sensor Tower</p>
              {data?.fetchErrors && data.fetchErrors.length > 0 && (
                <div style={{ marginTop: 8, textAlign: "left", background: "var(--surface-3)", borderRadius: 6, padding: "8px 12px" }}>
                  {data.fetchErrors.map((e, i) => (
                    <p key={i} style={{ fontSize: "10px", color: "var(--red-text)", fontFamily: "monospace" }}>{e}</p>
                  ))}
                </div>
              )}
              <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 6 }}>Check that your Sensor Tower API token has access to review data</p>
            </>
          ) : (
            <p style={{ fontSize: "12px", color: "var(--text-3)" }}>No reviews match the current filters</p>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.slice(0, 50).map(r => {
            const sm = SENT_MAP[r.sentiment] ?? SENT_MAP.neutral;
            return (
              <div key={r.id} style={{ ...CARD, padding: "12px 14px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ flexShrink: 0, textAlign: "center" }}>
                    <span style={{ fontSize: "13px", color: RATING_COLORS[r.rating], display: "block", lineHeight: 1 }}>
                      {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                    </span>
                    <span style={{ fontSize: "9px", color: "var(--text-3)", marginTop: 2, display: "block" }}>
                      {r.platform === "ios" ? "🍎" : "🤖"} {r.country}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {r.title && <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", marginBottom: 3 }}>{r.title}</p>}
                    <p style={{ fontSize: "11px", color: "var(--text-2)", lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" as const }}>
                      {r.content}
                    </p>
                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: "10px", padding: "1px 7px", borderRadius: 4, background: sm.bg, color: sm.color, border: `1px solid ${sm.color}33` }}>{sm.label}</span>
                      {r.tags.map(t => (
                        <span key={t} style={{ fontSize: "10px", padding: "1px 6px", borderRadius: 4, background: "var(--surface-3)", color: "var(--text-3)", border: "1px solid var(--border)" }}>
                          {TAG_LABELS[t] ?? t}
                        </span>
                      ))}
                      <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-3)" }}>
                        {r.version} · {new Date(r.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length > 50 && (
            <p style={{ textAlign: "center", fontSize: "11px", color: "var(--text-3)", padding: 8 }}>
              Showing 50 of {filtered.length} reviews
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function reviewBtnStyle(active: boolean): React.CSSProperties {
  return {
    padding: "3px 9px", borderRadius: 5, fontSize: "11px", cursor: "pointer",
    background: active ? "var(--surface-3)" : "transparent",
    border: `1px solid ${active ? "var(--border-strong)" : "var(--border)"}`,
    color: active ? "var(--text-1)" : "var(--text-3)",
  };
}
