import {
  KPIMetric,
  SparkPoint,
  Alert,
  ForecastMetric,
  RedditPost,
  KeywordTrend,
  StoreRating,
  AppRanking,
} from "@/lib/types";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { subDays, format } from "date-fns";

// ─── Helpers ───────────────────────────────────────────────────────────────────
function generateSparkline(
  base: number,
  volatility = 0.05,
  days = 14,
  precision = 0
): SparkPoint[] {
  let current = base;
  return Array.from({ length: days }, (_, i) => {
    const change = (Math.random() - 0.5) * 2 * volatility;
    current = current * (1 + change);
    return {
      day: format(subDays(new Date(), days - i), "MM/dd"),
      value: Number(current.toFixed(precision)),
    };
  });
}

function trend(wow: number): "up" | "down" | "flat" {
  if (wow > 0.5) return "up";
  if (wow < -0.5) return "down";
  return "flat";
}

// ─── KPI Service ───────────────────────────────────────────────────────────────
export const mockKPIs: KPIMetric[] = [
  {
    id: "dau",
    label: "DAU",
    value: 1_842_300,
    formatted: "1.84M",
    wow: -3.2,
    vs4wAvg: -1.8,
    vsForecast: -5.1,
    sparkline: generateSparkline(1_900_000, 0.03),
    unit: "number",
    trend: trend(-3.2),
  },
  {
    id: "revenue",
    label: "Revenue",
    value: 148_500,
    formatted: "$148.5K",
    wow: 6.4,
    vs4wAvg: 2.1,
    vsForecast: 1.3,
    sparkline: generateSparkline(140_000, 0.04),
    unit: "currency",
    trend: trend(6.4),
  },
  {
    id: "mtx_revenue",
    label: "MTX Revenue",
    value: 112_200,
    formatted: "$112.2K",
    wow: 8.1,
    vs4wAvg: 4.2,
    vsForecast: 2.7,
    sparkline: generateSparkline(104_000, 0.05),
    unit: "currency",
    trend: trend(8.1),
  },
  {
    id: "ad_revenue",
    label: "Ad Revenue",
    value: 36_300,
    formatted: "$36.3K",
    wow: 1.2,
    vs4wAvg: -0.8,
    vsForecast: -2.1,
    sparkline: generateSparkline(36_000, 0.03),
    unit: "currency",
    trend: trend(1.2),
  },
  {
    id: "conversion",
    label: "Conversion",
    value: 3.8,
    formatted: "3.8%",
    wow: -0.4,
    vs4wAvg: -0.6,
    vsForecast: -0.9,
    sparkline: generateSparkline(4.0, 0.04, 14, 2),
    unit: "percent",
    trend: trend(-0.4),
  },
  {
    id: "arpdau",
    label: "ARPDAU",
    value: 0.0806,
    formatted: "$0.081",
    wow: 9.8,
    vs4wAvg: 4.1,
    vsForecast: 3.2,
    sparkline: generateSparkline(0.074, 0.04, 14, 3),
    unit: "currency",
    trend: trend(9.8),
  },
  {
    id: "spenders",
    label: "Spenders",
    value: 69_920,
    formatted: "69.9K",
    wow: 4.5,
    vs4wAvg: 2.3,
    vsForecast: 0.8,
    sparkline: generateSparkline(67_000, 0.04),
    unit: "number",
    trend: trend(4.5),
  },
  {
    id: "installs",
    label: "Installs",
    value: 44_100,
    formatted: "44.1K",
    wow: -7.3,
    vs4wAvg: -4.2,
    vsForecast: -9.8,
    sparkline: generateSparkline(47_600, 0.05),
    unit: "number",
    trend: trend(-7.3),
  },
];

// ─── Alerts ────────────────────────────────────────────────────────────────────
export const mockAlerts: Alert[] = [
  {
    id: "a1",
    severity: "critical",
    title: "DAU down 3.2% WoW",
    description: "Daily Active Users dropped below 4-week rolling average. Investigate retention funnel.",
    metric: "dau",
    delta: -3.2,
    timestamp: new Date().toISOString(),
  },
  {
    id: "a2",
    severity: "critical",
    title: "Installs -7.3% WoW",
    description: "Install volume is 9.8% below FY forecast. UA spend may need adjustment.",
    metric: "installs",
    delta: -7.3,
    timestamp: new Date().toISOString(),
  },
  {
    id: "a3",
    severity: "warning",
    title: "Conversion rate below 4-week avg",
    description: "Conversion at 3.8% vs 4.4% rolling average. Check current offer mix.",
    metric: "conversion",
    delta: -0.6,
    timestamp: new Date().toISOString(),
  },
  {
    id: "a4",
    severity: "warning",
    title: "Reddit complaint spike detected",
    description: "23 posts about 'matchmaking lag' in the last 24 hours — up 180% from baseline.",
    timestamp: new Date().toISOString(),
  },
  {
    id: "a5",
    severity: "info",
    title: "ARPDAU at all-time high",
    description: "ARPDAU reached $0.081 — 9.8% WoW growth driven by current Championship event.",
    metric: "arpdau",
    delta: 9.8,
    timestamp: new Date().toISOString(),
  },
];

// ─── Trend Chart Data ──────────────────────────────────────────────────────────
export function generateTrendData(days = 30) {
  const data = [];
  let dau = 1_900_000;
  let rev = 145_000;
  for (let i = days; i >= 0; i--) {
    const date = subDays(new Date(), i);
    dau = dau * (1 + (Math.random() - 0.52) * 0.04);
    rev = rev * (1 + (Math.random() - 0.48) * 0.05);
    data.push({
      label: format(date, "MMM d"),
      DAU: Math.round(dau),
      Revenue: Math.round(rev),
    });
  }
  return data;
}

// ─── Forecast Service ──────────────────────────────────────────────────────────
export const mockForecastMetrics: ForecastMetric[] = (() => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Revenue
  const revForecast = [3_800_000, 3_650_000, 4_100_000, 3_900_000, 4_200_000, 4_500_000, 4_300_000, 4_600_000, 4_400_000, 4_800_000, 5_000_000, 5_200_000];
  const revActual   = [3_720_000, 3_810_000, 3_980_000, 4_050_000, null, null, null, null, null, null, null, null];

  // DAU
  const dauForecast = [2_000_000, 1_950_000, 2_050_000, 2_100_000, 2_080_000, 2_150_000, 2_200_000, 2_250_000, 2_300_000, 2_350_000, 2_400_000, 2_500_000];
  const dauActual   = [1_980_000, 1_920_000, 2_010_000, 1_842_300, null, null, null, null, null, null, null, null];

  // MTX Revenue
  const mtxForecast = [2_850_000, 2_740_000, 3_080_000, 2_930_000, 3_150_000, 3_380_000, 3_230_000, 3_450_000, 3_300_000, 3_600_000, 3_750_000, 3_900_000];
  const mtxActual   = [2_790_000, 2_860_000, 2_985_000, 3_080_000, null, null, null, null, null, null, null, null];

  // Installs
  const installForecast = [420_000, 390_000, 450_000, 435_000, 460_000, 490_000, 470_000, 500_000, 480_000, 510_000, 540_000, 570_000];
  const installActual   = [405_000, 378_000, 430_000, 395_000, null, null, null, null, null, null, null, null];

  function makeMetric(
    id: string,
    label: string,
    unit: "currency" | "number" | "percent",
    forecast: number[],
    actual: (number | null)[]
  ): ForecastMetric {
    const withActual = actual.filter((a): a is number => a !== null);
    const ytdForecast = forecast.slice(0, withActual.length).reduce((a, b) => a + b, 0);
    const ytdActual   = withActual.reduce((a, b) => a + b, 0);
    const ytdVariancePct = ytdForecast !== 0 ? ((ytdActual - ytdForecast) / ytdForecast) * 100 : 0;
    return {
      id,
      label,
      unit,
      ytdForecast,
      ytdActual,
      ytdVariancePct,
      data: months.map((m, i) => {
        const fc  = forecast[i];
        const act = actual[i] as number | null;
        const variance    = act != null ? act - fc : undefined;
        const variancePct = act != null && fc !== 0 ? (variance! / fc) * 100 : undefined;
        return { date: m, forecast: fc, actual: act, variance, variancePct };
      }),
    };
  }

  return [
    makeMetric("revenue",     "Revenue",     "currency", revForecast,     revActual),
    makeMetric("dau",         "DAU",         "number",   dauForecast,     dauActual),
    makeMetric("mtx_revenue", "MTX Revenue", "currency", mtxForecast,     mtxActual),
    makeMetric("installs",    "Installs",    "number",   installForecast, installActual),
  ];
})();

// ─── Reddit / Community ────────────────────────────────────────────────────────
export const mockRedditPosts: RedditPost[] = [
  {
    id: "r1",
    title: "Arena matchmaking is absolutely broken this week — impossible to climb",
    subreddit: "PlantsVSZombies",
    author: "Sunflower_Fan99",
    score: 847,
    comments: 203,
    sentiment: "negative",
    sentimentScore: -0.82,
    url: "https://reddit.com/r/PlantsVSZombies",
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    flair: "Bug Report",
    keywords: ["arena", "matchmaking", "broken", "unfair"],
  },
  {
    id: "r2",
    title: "Thymed Event rewards are AMAZING — best event in months!",
    subreddit: "PlantsVSZombies",
    author: "PeaShooterPro",
    score: 1240,
    comments: 156,
    sentiment: "positive",
    sentimentScore: 0.91,
    url: "https://reddit.com/r/PlantsVSZombies",
    createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    flair: "Event",
    keywords: ["thymed event", "rewards", "amazing"],
  },
  {
    id: "r3",
    title: "New seed packet bundle worth it? My thoughts after 2 weeks",
    subreddit: "PlantsVSZombies",
    author: "ZombieSlayer22",
    score: 543,
    comments: 89,
    sentiment: "neutral",
    sentimentScore: 0.12,
    url: "https://reddit.com/r/PlantsVSZombies",
    createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    flair: "Discussion",
    keywords: ["seed packets", "value", "review"],
  },
  {
    id: "r4",
    title: "Server downtime cost me a Penny's Pursuit reward — no compensation",
    subreddit: "PlantsVSZombies",
    author: "WalnutDefender",
    score: 1100,
    comments: 312,
    sentiment: "negative",
    sentimentScore: -0.76,
    url: "https://reddit.com/r/PlantsVSZombies",
    createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
    flair: "Complaint",
    keywords: ["server", "downtime", "compensation", "penny's pursuit"],
  },
  {
    id: "r5",
    title: "Finally maxed all plants after 2 years — AMA",
    subreddit: "PlantsVSZombies",
    author: "GardenMaster",
    score: 2100,
    comments: 445,
    sentiment: "positive",
    sentimentScore: 0.88,
    url: "https://reddit.com/r/PlantsVSZombies",
    createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    flair: "Achievement",
    keywords: ["maxed", "milestone", "achievement"],
  },
];

export const mockKeywordTrends: KeywordTrend[] = [
  { keyword: "arena", count: 89, delta: 180, sentiment: "negative" },
  { keyword: "thymed event", count: 134, delta: 42, sentiment: "positive" },
  { keyword: "server", count: 67, delta: 95, sentiment: "negative" },
  { keyword: "seed packets", count: 112, delta: 28, sentiment: "positive" },
  { keyword: "crash", count: 55, delta: 210, sentiment: "negative" },
  { keyword: "update", count: 78, delta: 15, sentiment: "neutral" },
  { keyword: "penny's pursuit", count: 43, delta: -12, sentiment: "neutral" },
  { keyword: "plants", count: 201, delta: 67, sentiment: "positive" },
];

// ─── External Signals ──────────────────────────────────────────────────────────
export const mockStoreRatings: StoreRating[] = [
  { platform: "ios", rating: 4.6, totalRatings: 284_000, delta7d: 0.1 },
  { platform: "android", rating: 4.3, totalRatings: 1_820_000, delta7d: -0.2 },
];

export const mockAppRankings: AppRanking[] = [
  { platform: "ios", category: "Strategy Games", rank: 4, delta7d: -1 },
  { platform: "android", category: "Strategy Games", rank: 6, delta7d: 2 },
  { platform: "ios", category: "All Games", rank: 42, delta7d: -3 },
  { platform: "android", category: "All Games", rank: 58, delta7d: 5 },
];

export const mockAISummary = `This week's top movers: Revenue surged +6.4% WoW driven by the Championship event, and ARPDAU hit an all-time high of $0.081. However, DAU declined 3.2% and installs are tracking 9.8% below FY forecast, suggesting UA efficiency is weakening. Conversion dropped to 3.8% vs the 4.4% rolling average, so the current offer mix may need optimization. Reddit sentiment is mixed: high praise for event rewards, but matchmaking complaints spiked 180%. Recommended action: review UA targeting, audit matchmaking queue logic, and consider a targeted retention push for the lapsed D7-D14 cohort.`;
