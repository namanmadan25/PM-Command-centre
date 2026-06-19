// ── KPI Types ──────────────────────────────────────────────
export type KPIMetricId =
  | "dau"
  | "revenue"
  | "mtx_revenue"
  | "ad_revenue"
  | "conversion"
  | "arpdau"
  | "spenders"
  | "installs";

export interface SparkPoint {
  day: string;
  value: number;
}

export interface KPIMetric {
  id: KPIMetricId;
  label: string;
  value: number;
  formatted: string;
  wow: number;
  vs4wAvg: number;
  vsForecast: number;
  sparkline: SparkPoint[];
  unit: "number" | "currency" | "percent";
  trend: "up" | "down" | "flat";
  invertDelta?: boolean;
}

// ── Alert Types ─────────────────────────────────────────────
export type AlertSeverity = "critical" | "warning" | "info";

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  metric?: string;
  delta?: number;
  timestamp: string;
  dismissed?: boolean;
}

// ── Generic Forecast Types (kept for ChartWidget compatibility) ──────────────
export interface ForecastDataPoint {
  date: string;
  forecast: number;
  actual: number | null;
  variance?: number;
  variancePct?: number;
}

export interface ForecastMetric {
  id: string;
  label: string;
  unit: "number" | "currency" | "percent";
  data: ForecastDataPoint[];
  ytdForecast: number;
  ytdActual: number;
  ytdVariancePct: number;
}

export interface ParsedForecastSheet {
  sheetName: string;
  metric: ForecastMetric;
}

export type ParseStatus = "idle" | "parsing" | "success" | "error";

export interface ForecastUploadState {
  status: ParseStatus;
  fileName?: string;
  sheets?: ParsedForecastSheet[];
  error?: string;
}

// ── EA / PvZ2 Forecast Types ────────────────────────────────────────────────

/** The four estimate revision cycles EA uses per fiscal year */
export type EstimateVintage = "march" | "july" | "october" | "january";

export const VINTAGE_LABELS: Record<EstimateVintage, string> = {
  march:   "March Estimate",
  july:    "July Estimate",
  october: "October Estimate",
  january: "January Estimate",
};

/** EA Fiscal Year: April 1 → March 31. Week starts Sunday. */
export interface EAFiscalYear {
  label: string;       // "FY27"
  calendarYear: number; // 2026 (start calendar year of FY27)
  isEstimate: boolean;  // true = plan / forecast, false = actuals
}

/** One row from the Summary sheet — a single KPI across all FYs */
export interface SummaryRow {
  metricLabel: string;
  unit: "currency" | "number" | "percent";
  values: Record<string, number | null>; // "FY24" -> value
}

/** Revenue attribution column names from Cforecast sheet */
export const REVENUE_ATTRIBUTION_KEYS = [
  "recpack",
  "specialEvents",
  "blackmarket",
  "crates",
  "vault",
  "lto",
  "baseline",
  "additionalRevenue",
] as const;

export type RevenueAttributionKey = typeof REVENUE_ATTRIBUTION_KEYS[number];

export const REVENUE_ATTRIBUTION_LABELS: Record<RevenueAttributionKey, string> = {
  recpack:           "Rec Pack",
  specialEvents:     "Special Events",
  blackmarket:       "Black Market",
  crates:            "Crates",
  vault:             "Vault",
  lto:               "LTO",
  baseline:          "Baseline",
  additionalRevenue: "Additional Revenue",
};

export const REVENUE_ATTRIBUTION_COLORS: Record<RevenueAttributionKey, string> = {
  recpack:           "#5B5CF6",
  specialEvents:     "#22C55E",
  blackmarket:       "#F59E0B",
  crates:            "#EF4444",
  vault:             "#A78BFA",
  lto:               "#38BDF8",
  baseline:          "#FB923C",
  additionalRevenue: "#E879F9",
};

/** One row from the Cforecast sheet */
export interface CforecastRow {
  date: string;             // ISO date "2026-04-06"
  fy: string;               // "FY27"
  eaWeek: number;           // EA week number (1–52/53)
  isEstimate: boolean;      // true = FY27+ forecast, false = historical actual
  recpack: number;
  specialEvents: number;
  blackmarket: number;
  crates: number;
  vault: number;
  lto: number;
  baseline: number;
  additionalRevenue: number;
  mtxRevenue: number;
  adRevenue: number;
  totalRevenue: number;
  dau?: number;
  installs?: number;
  mtxArpdau?: number;
  programmaticAdArpdau?: number;
  owArpdau?: number;
}

/** One content/event entry from the Dates sheet */
export interface ContentCalendarEntry {
  date: string;       // ISO date
  fy: string;
  eaWeek: number;
  label: string;      // event/content label
  type?: string;      // event type if available
}

/** The complete parsed EA forecast file (one vintage) */
export interface EAForecastFile {
  vintage: EstimateVintage;
  vintageLabel: string;  // "March 2025 Estimate"
  fileName: string;
  uploadedAt: string;
  fiscalYears: EAFiscalYear[];
  estimateFYs: string[];   // FY labels that are plan/estimates
  summaryRows: SummaryRow[];
  cforecastRows: CforecastRow[];
  calendarEntries: ContentCalendarEntry[];
}

/** Weekly aggregation of Cforecast rows */
export interface WeeklyCforecast {
  fy: string;
  eaWeek: number;
  weekStartDate: string;
  isEstimate: boolean;
  recpack: number;
  specialEvents: number;
  blackmarket: number;
  crates: number;
  vault: number;
  lto: number;
  baseline: number;
  additionalRevenue: number;
  mtxRevenue: number;
  adRevenue: number;
  totalRevenue: number;
  dau?: number;
  installs?: number;
  mtxArpdau?: number;
  programmaticAdArpdau?: number;
  owArpdau?: number;
}

/** State for multi-vintage comparison */
export interface VintageStore {
  march?:   EAForecastFile;
  july?:    EAForecastFile;
  october?: EAForecastFile;
  january?: EAForecastFile;
}

// ── Chart Types ──────────────────────────────────────────────
export interface ChartDataPoint {
  label: string;
  [key: string]: string | number;
}

// ── Reddit / Community Types ─────────────────────────────────
export type Sentiment = "positive" | "negative" | "neutral";

export interface RedditPost {
  id: string;
  title: string;
  subreddit: string;
  author: string;
  score: number;
  comments: number;
  sentiment: Sentiment;
  sentimentScore: number;
  url: string;
  createdAt: string;
  flair?: string;
  keywords: string[];
}

export interface KeywordTrend {
  keyword: string;
  count: number;
  delta: number;
  sentiment: Sentiment;
}

// ── External Platform Types ──────────────────────────────────
export interface StoreRating {
  platform: "ios" | "android";
  rating: number;
  totalRatings: number;
  delta7d: number;
}

export interface AppRanking {
  platform: "ios" | "android";
  category: string;
  rank: number;
  delta7d: number;
}
