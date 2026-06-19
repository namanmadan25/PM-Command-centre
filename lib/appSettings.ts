/**
 * PvZ2 PM Command Center — App Settings
 *
 * Single source of truth for all runtime-configurable settings.
 * Stored in localStorage under SETTINGS_KEY.
 * Design: typed, versioned, default-mergeable so future fields auto-appear.
 */

export const SETTINGS_KEY = "pvz2-pm-settings-v1";

// ── Coverage Sources ──────────────────────────────────────────────────────────

export type SourceType = "RSS" | "API" | "Manual" | "Web";
export type SourceCategory = "Gaming" | "Mobile" | "Industry" | "Competitor" | "Finance" | "Social" | "Other";

export interface CoverageSource {
  id:        string;
  name:      string;
  type:      SourceType;
  url:       string;
  category:  SourceCategory;
  enabled:   boolean;
  priority:  "high" | "normal" | "low";
  refreshHz: "realtime" | "hourly" | "daily" | "manual";
  notes:     string;
}

// ── YouTube Settings ──────────────────────────────────────────────────────────

export interface YouTubeSettings {
  enabled:                 boolean;
  trustedOnly:             boolean;
  showCurated:             boolean;
  showDiscovered:          boolean;
  hideLowConfidence:       boolean;
  mainFeedThreshold:       number;   // 0–1
  unknownChannelThreshold: number;   // 0–1
  liveOpsThreshold:        number;   // 0–1
  minViewsUnknown:         number;
  maxVideosDisplayed:      number;
  trustedChannels:         string[]; // channel IDs
  blockedChannels:         string[]; // channel IDs
  blockedKeywords:         string[];
  allowedCategories:       string[];
  categoryKillSwitches:    Record<string, boolean>;
}

// ── Plan vs Actual Settings ───────────────────────────────────────────────────

export type PlanMetric = "dau" | "totalRevenue" | "mtxRevenue" | "adRevenue" | "installs" | "conversion" | "arpdau" | "spenders";
export type TimeGrain  = "daily" | "weekly" | "monthly";
export type VarianceView = "absolute" | "percentage" | "both";

export interface PlanActualSettings {
  selectedMetrics:  PlanMetric[];
  timeGrain:        TimeGrain;
  varianceView:     VarianceView;
  showActuals:      boolean;
  activeVintages:   string[]; // vintage keys: "march", "july", etc.
}

// ── Export Settings ───────────────────────────────────────────────────────────

export type ExportFormat = "csv" | "excel" | "markdown" | "clipboard";

export interface ExportPreset {
  id:      string;
  label:   string;
  scope:   "coverage" | "kpis" | "plan_actual" | "reddit" | "youtube" | "weekly";
  format:  ExportFormat;
  enabled: boolean;
}

// ── Game Settings ─────────────────────────────────────────────────────────────
// Identifies the main game this Command Center is tracking.
// Server-side API routes read these from settings.json via lib/serverSettings.ts.

export interface GameSettings {
  mainGameName:     string; // Display name used in queries, e.g. "Plants vs Zombies 2"
  gameIosId:        string; // App Store numeric ID, e.g. "597986893"
  gameAndroidId:    string; // Play Store package ID, e.g. "com.ea.game.pvz2_row"
  subreddit:        string; // Reddit community, e.g. "PlantsVSZombies" (no r/)
  redashQueryId:    string; // Default Redash query ID for actuals
  forecastYtdStart: string; // YYYY-MM-DD — start of current fiscal year for YTD tracking
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  mainGameName:     "Plants vs Zombies 2",
  gameIosId:        "597986893",
  gameAndroidId:    "com.ea.game.pvz2_row",
  subreddit:        "PlantsVSZombies",
  redashQueryId:    "",
  forecastYtdStart: "2026-04-01",
};

// ── Competitors ───────────────────────────────────────────────────────────────

export type CompetitorCategory = "Direct" | "Adjacent" | "Benchmark" | "Other";

export interface Competitor {
  id:        string;
  name:      string;
  iosId?:    string;   // App Store numeric ID, e.g. "1270436220"
  androidId?: string;  // Play Store package ID, e.g. "com.gameloft.android.ANMP.GloftA9HM"
  gameId?:   string;
  category:  CompetitorCategory;
  storeUrl:  string;
  enabled:   boolean;
  notes:     string;
}

// ── UI Preferences ────────────────────────────────────────────────────────────

export interface UIPreferences {
  compactMode:        boolean;
  showKPISparklines:  boolean;
  defaultDateRange:   "7d" | "30d" | "90d" | "ytd";
  sidebarCollapsed:   boolean;
  colorAccent:        string;   // hex
  animationsEnabled:  boolean;
  densityLevel:       "comfortable" | "compact" | "spacious";
}

// ── Home Widget Controls ──────────────────────────────────────────────────────

export type HomeWidgetId = "kpiCards" | "forecastYTD" | "redditFeed" | "industryNews" | "navCards" | "wbrSnapshot";

export interface HomeWidget {
  id:      HomeWidgetId;
  label:   string;
  enabled: boolean;
  order:   number;
}

// ── Tab Kill Switches ─────────────────────────────────────────────────────────

export type TabId = "dashboard" | "metrics" | "forecast" | "community" | "industry" | "dashboards" | "queries" | "external" | "business-review";

export interface TabConfig {
  id:      TabId;
  label:   string;
  href:    string;
  enabled: boolean;
}

// ── WBR Field Map ─────────────────────────────────────────────────────────────
// Override the auto-detection with exact Redash column names.
// Leave empty string to use auto-detection.
export interface WBRFieldMap {
  installs:      string;
  dau:           string;
  gross_revenue: string;
}

export const DEFAULT_WBR_FIELD_MAP: WBRFieldMap = {
  installs:      "",
  dau:           "",
  gross_revenue: "",
};

// ── Google Sheets Settings ────────────────────────────────────────────────────

export interface GoogleSheetsSettings {
  enabled:             boolean;
  spreadsheetId:       string; // from the Sheets URL
  sheetName:           string; // tab name to write into
  serviceAccountEmail: string;
  serviceAccountKey:   string; // PEM private key (stored locally)
  dataRange:           string; // top-left of 2-col data block, e.g. "B3"
  summaryCell:         string; // cell for week dates + metadata, e.g. "E1"
}

export const DEFAULT_GOOGLE_SHEETS: GoogleSheetsSettings = {
  enabled:             false,
  spreadsheetId:       "",
  sheetName:           "WBR",
  serviceAccountEmail: "",
  serviceAccountKey:   "",
  dataRange:           "B3",
  summaryCell:         "E1",
};

// ── PM Copilot Settings ───────────────────────────────────────────────────────

export type AIProvider = "openai" | "anthropic" | "gemini";

export const AI_MODELS: Record<AIProvider, { id: string; label: string }[]> = {
  openai: [
    { id: "gpt-4o",          label: "GPT-4o"          },
    { id: "gpt-4o-mini",     label: "GPT-4o Mini"     },
    { id: "gpt-4-turbo",     label: "GPT-4 Turbo"     },
    { id: "gpt-3.5-turbo",   label: "GPT-3.5 Turbo"   },
  ],
  anthropic: [
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-20241022",  label: "Claude 3.5 Haiku"  },
    { id: "claude-3-opus-20240229",     label: "Claude 3 Opus"     },
  ],
  gemini: [
    { id: "gemini-2.5-flash",      label: "Gemini 2.5 Flash (Free ✓)"      },
    { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite (Free ✓)" },
    { id: "gemini-2.5-pro",        label: "Gemini 2.5 Pro (Free ✓)"        },
    { id: "gemini-2.0-flash",      label: "Gemini 2.0 Flash (Paid only)"   },
    { id: "gemini-1.5-flash",      label: "Gemini 1.5 Flash"               },
    { id: "gemini-1.5-pro",        label: "Gemini 1.5 Pro"                 },
  ],
};

export interface CopilotSettings {
  enabled:              boolean;
  provider:             AIProvider;
  apiKey:               string;
  model:                string;
  systemPromptAddendum: string;
  includeKPIs:          boolean;
  includeReddit:        boolean;
  includeForecast:      boolean;
  includeCoverage:      boolean;
  maxTokens:            number;
  temperature:          number;
  suggestedPrompts:     string[];
}

// ── Debug / Feature Flags ─────────────────────────────────────────────────────

export interface DebugSettings {
  featureFlags: Record<string, boolean>;
  logLevel:     "error" | "warn" | "info" | "debug";
}

// ── Root AppSettings ──────────────────────────────────────────────────────────

export interface AppSettings {
  _version:        number;
  gameSettings:    GameSettings;
  homeWidgets:     HomeWidget[];
  enabledTabs:     TabConfig[];
  coverageSources: CoverageSource[];
  youtubeSettings: YouTubeSettings;
  planActual:      PlanActualSettings;
  exportPresets:   ExportPreset[];
  competitors:     Competitor[];
  uiPreferences:   UIPreferences;
  wbrFieldMap:     WBRFieldMap;
  googleSheets:    GoogleSheetsSettings;
  copilot:         CopilotSettings;
  debug:           DebugSettings;
}

// ── Defaults ──────────────────────────────────────────────────────────────────

export const DEFAULT_HOME_WIDGETS: HomeWidget[] = [
  { id: "kpiCards",     label: "KPI Cards",            enabled: true,  order: 0 },
  { id: "wbrSnapshot",  label: "WBR Snapshot",          enabled: true,  order: 1 },
  { id: "forecastYTD",  label: "Forecast YTD",          enabled: true,  order: 2 },
  { id: "redditFeed",   label: "Reddit Community",      enabled: true,  order: 3 },
  { id: "industryNews", label: "Industry News",         enabled: true,  order: 4 },
  { id: "navCards",     label: "Navigation Cards",      enabled: true,  order: 5 },
];

export const DEFAULT_TABS: TabConfig[] = [
  { id: "dashboard",       label: "Home",            href: "/dashboard",       enabled: true },
  { id: "metrics",         label: "Daily Metrics",   href: "/metrics",         enabled: true },
  { id: "forecast",        label: "Forecast",        href: "/forecast",        enabled: true },
  { id: "community",       label: "Community",       href: "/community",       enabled: true },
  { id: "industry",        label: "Gaming Industry", href: "/industry",        enabled: true },
  { id: "dashboards",      label: "Dashboards",      href: "/dashboards",      enabled: true },
  { id: "queries",         label: "Queries",         href: "/queries",         enabled: true },
  { id: "external",        label: "Ext. Signals",    href: "/external",        enabled: true },
  { id: "business-review", label: "Business Review", href: "/business-review", enabled: true },
];

export const DEFAULT_COVERAGE_SOURCES: CoverageSource[] = [
  { id: "polygon",      name: "Polygon",          type: "RSS", url: "https://www.polygon.com/rss/index.xml",            category: "Gaming",   enabled: true,  priority: "high",   refreshHz: "hourly", notes: "" },
  { id: "ign",          name: "IGN",              type: "RSS", url: "https://feeds.feedburner.com/ign/all",             category: "Gaming",   enabled: true,  priority: "high",   refreshHz: "hourly", notes: "" },
  { id: "gamespot",     name: "GameSpot",         type: "RSS", url: "https://www.gamespot.com/feeds/mashup/",           category: "Gaming",   enabled: true,  priority: "normal", refreshHz: "hourly", notes: "" },
  { id: "pocketgamer",  name: "Pocket Gamer",     type: "RSS", url: "https://www.pocketgamer.com/rss/",                 category: "Mobile",   enabled: true,  priority: "high",   refreshHz: "daily",  notes: "" },
  { id: "mobilegamer",  name: "Mobile Gamer",     type: "RSS", url: "https://mobilegamer.biz/feed/",                   category: "Mobile",   enabled: true,  priority: "normal", refreshHz: "daily",  notes: "" },
  { id: "techcrunch",   name: "TechCrunch Games", type: "RSS", url: "https://techcrunch.com/category/gaming/feed/",    category: "Industry", enabled: false, priority: "low",    refreshHz: "daily",  notes: "" },
];

export const DEFAULT_YOUTUBE_SETTINGS: YouTubeSettings = {
  enabled:                 true,
  trustedOnly:             false,
  showCurated:             true,
  showDiscovered:          true,
  hideLowConfidence:       true,
  mainFeedThreshold:       0.5,
  unknownChannelThreshold: 0.65,
  liveOpsThreshold:        0.4,
  minViewsUnknown:         1000,
  maxVideosDisplayed:      20,
  trustedChannels:         [],
  blockedChannels:         [],
  blockedKeywords:         [],
  allowedCategories:       ["Main Feed", "Live Ops", "Competitor"],
  categoryKillSwitches:    {},
};

export const DEFAULT_PLAN_ACTUAL: PlanActualSettings = {
  selectedMetrics: ["mtxRevenue", "totalRevenue", "dau"],
  timeGrain:       "daily",
  varianceView:    "percentage",
  showActuals:     true,
  activeVintages:  ["march"],
};

export const DEFAULT_EXPORT_PRESETS: ExportPreset[] = [
  { id: "yesterday_metrics", label: "Yesterday Metrics Summary",  scope: "kpis",         format: "clipboard", enabled: true },
  { id: "weekly_review",     label: "Weekly PM Review",           scope: "weekly",       format: "markdown",  enabled: true },
  { id: "coverage_digest",   label: "Coverage Digest",            scope: "coverage",     format: "csv",       enabled: true },
  { id: "plan_actual",       label: "Plan vs Actual Export",      scope: "plan_actual",  format: "csv",       enabled: true },
  { id: "industry_videos",   label: "Industry Videos Digest",     scope: "youtube",      format: "markdown",  enabled: true },
  { id: "reddit_insights",   label: "Reddit Insights",            scope: "reddit",       format: "clipboard", enabled: true },
];

export const DEFAULT_COMPETITORS: Competitor[] = [
  { id: "raid_rush",      name: "Raid Rush: Tower Defense TD",  iosId: "1662335371",  androidId: "com.wireless.defenseland",             category: "Direct",    storeUrl: "https://play.google.com/store/apps/details?id=com.wireless.defenseland",     enabled: true, notes: "Tower defense competitor" },
  { id: "rush_royale",    name: "Rush Royale: Tower Defense TD", iosId: "1530535873",  androidId: "com.my.defense",                       category: "Direct",    storeUrl: "https://play.google.com/store/apps/details?id=com.my.defense",               enabled: true, notes: "Tower defense competitor" },
  { id: "clash_royale",   name: "Clash Royale",                  iosId: "1053012308",  androidId: "com.supercell.clashroyale",            category: "Adjacent",  storeUrl: "https://play.google.com/store/apps/details?id=com.supercell.clashroyale",    enabled: true, notes: "Top-grossing strategy/defense benchmark" },
  { id: "kingdom_guard",  name: "Kingdom Guard: Tower Defense",  iosId: "1570095804",  androidId: "com.tap4fun.odin.kingdomguard",        category: "Direct",    storeUrl: "https://play.google.com/store/apps/details?id=com.tap4fun.odin.kingdomguard",enabled: true, notes: "Tower defense competitor" },
  { id: "lucky_defense",  name: "Lucky Defense",                 iosId: "6482291732",  androidId: "com.percent.aos.luckydefense",         category: "Direct",    storeUrl: "https://play.google.com/store/apps/details?id=com.percent.aos.luckydefense", enabled: true, notes: "Tower defense competitor" },
];

export const DEFAULT_UI_PREFS: UIPreferences = {
  compactMode:       false,
  showKPISparklines: true,
  defaultDateRange:  "30d",
  sidebarCollapsed:  false,
  colorAccent:       "#16A34A",
  animationsEnabled: true,
  densityLevel:      "comfortable",
};

export const DEFAULT_COPILOT: CopilotSettings = {
  enabled:              false,
  provider:             "openai",
  apiKey:               "",
  model:                "gpt-4o-mini",
  systemPromptAddendum: "",
  includeKPIs:          true,
  includeReddit:        true,
  includeForecast:      true,
  includeCoverage:      false,
  maxTokens:            512,
  temperature:          0.4,
  suggestedPrompts: [
    "Why did DAU drop yesterday?",
    "Show top negative Reddit themes",
    "Compare this week vs 4-week avg",
    "Summarize event performance",
    "What's the revenue forecast variance?",
    "Any anomalies I should know about?",
  ],
};

export const DEFAULT_DEBUG: DebugSettings = {
  featureFlags: {
    enableAIInsights:    false,
    enableExperiments:   false,
    enableBetaExports:   false,
    enableDebugPanel:    false,
  },
  logLevel: "warn",
};

export const DEFAULT_SETTINGS: AppSettings = {
  _version:        1,
  gameSettings:    DEFAULT_GAME_SETTINGS,
  homeWidgets:     DEFAULT_HOME_WIDGETS,
  enabledTabs:     DEFAULT_TABS,
  coverageSources: DEFAULT_COVERAGE_SOURCES,
  youtubeSettings: DEFAULT_YOUTUBE_SETTINGS,
  planActual:      DEFAULT_PLAN_ACTUAL,
  exportPresets:   DEFAULT_EXPORT_PRESETS,
  competitors:     DEFAULT_COMPETITORS,
  uiPreferences:   DEFAULT_UI_PREFS,
  wbrFieldMap:     DEFAULT_WBR_FIELD_MAP,
  googleSheets:    DEFAULT_GOOGLE_SHEETS,
  copilot:         DEFAULT_COPILOT,
  debug:           DEFAULT_DEBUG,
};

// ── Storage helpers ───────────────────────────────────────────────────────────

/** Deep-merge saved settings over defaults so new fields always appear */
function deepMerge<T>(base: T, override: Partial<T>): T {
  const result = { ...base };
  for (const key in override) {
    const b = base[key];
    const o = override[key];
    if (Array.isArray(o)) {
      // Arrays replace entirely (user-managed lists)
      (result as Record<string, unknown>)[key] = o;
    } else if (o && typeof o === "object" && !Array.isArray(o) && b && typeof b === "object") {
      (result as Record<string, unknown>)[key] = deepMerge(b as object, o as object);
    } else if (o !== undefined) {
      (result as Record<string, unknown>)[key] = o;
    }
  }
  return result;
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const saved = JSON.parse(raw) as Partial<AppSettings>;
    const merged = deepMerge(DEFAULT_SETTINGS, saved);

    // Ensure any new default tabs added after the user last saved are included
    const savedTabIds = new Set(merged.enabledTabs.map(t => t.id));
    const missingTabs = DEFAULT_TABS.filter(t => !savedTabIds.has(t.id));
    if (missingTabs.length > 0) {
      merged.enabledTabs = [...merged.enabledTabs, ...missingTabs];
    }

    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: AppSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    console.error("Failed to save settings to localStorage");
  }
}

export function resetSettings(): AppSettings {
  if (typeof window !== "undefined") localStorage.removeItem(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS };
}

/** Generate a simple collision-resistant ID */
export function genId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
