import { NextRequest, NextResponse } from "next/server";

const CACHE_TTL_MS = 10 * 60 * 1000;
const PROJECT = "api-project-103084406889";
const ANDROID_TABLE = `${PROJECT}.firebase_crashlytics.com_ea_game_pvz2_row_ANDROID`;
const IOS_TABLE     = `${PROJECT}.firebase_crashlytics.com_ea_game_pvz2_IOS`;
const ANALYTICS_DATASET = `${PROJECT}.analytics_216282959`;

// Per-filter cache so different filter combos are stored separately
const cacheMap = new Map<string, { data: FirebaseData; fetchedAt: number }>();

export interface FirebaseCrashIssue {
  id: string;
  title: string;
  subtitle: string;
  platform: "android" | "ios" | "ios_china";
  crashCount: number;
  affectedUsers: number;
  lastSeen: string;
  version?: string;
}

export interface FirebaseRelease {
  app: "android" | "ios" | "ios_china";
  version: string;
  rollout: number;
  releasedAt: string;
  status: "healthy" | "watch" | "risk";
  notes: string;
}

export interface FirebaseData {
  live: boolean;
  cached?: boolean;
  fetchedAt: string;
  availableVersions: string[];
  filters: { days: number; platform: string; version: string | null };
  source: {
    projectId: string;
    crashlyticsDataset: string;
    analyticsDataset: string;
    performanceDataset: string;
  };
  crashlytics: {
    crashFreeUsersPct: number;
    crashFreeReliable: boolean; // false when only fatal events exist (no non-fatal baseline)
    affectedUsers7d: number;
    crashes7d: number;
    issuesOpen: number;
    trend: { date: string; crashes: number; affectedUsers: number }[];
    platformTrend: {
      android: { date: string; crashes: number; affectedUsers: number }[];
      ios:     { date: string; crashes: number; affectedUsers: number }[];
    };
    topIssues: FirebaseCrashIssue[];
  };
  analytics: {
    dau: number;
    dauDelta: number;
    sessions: number;
    sessionsDelta: number;
    avgSessionMinutes: number;
    retention1d: number;
    retention7d: number;
    trend: { date: string; dau: number; sessions: number }[];
  };
  performance: {
    coldStartMs: number;
    coldStartDelta: number;
    networkP50Ms: number;
    networkP95Ms: number;
    slowFramesPct: number;
    frozenFramesPct: number;
    trend: { date: string; coldStartMs: number; networkP50Ms: number }[];
  };
  releases: FirebaseRelease[];
}

function isoDay(offset: number): string {
  const d = new Date(Date.now() + offset * 86400000);
  return d.toISOString().slice(0, 10);
}

function buildMockData(days = 14): FirebaseData {
  const crashTrend = Array.from({ length: days }, (_, idx) => ({
    date: isoDay(idx - days + 1),
    crashes: Math.round(145 + Math.sin(idx * 0.55) * 36),
    affectedUsers: Math.round(102 + Math.sin(idx * 0.55) * 24),
  }));
  const analyticsTrend = Array.from({ length: days }, (_, idx) => ({
    date: isoDay(idx - days + 1),
    dau: Math.round(186000 + Math.sin(idx * 0.4) * 9000),
    sessions: Math.round(422000 + Math.cos(idx * 0.45) * 21000),
  }));
  const performanceTrend = Array.from({ length: days }, (_, idx) => ({
    date: isoDay(idx - days + 1),
    coldStartMs: Math.round(2140 + Math.cos(idx * 0.35) * 110),
    networkP50Ms: Math.round(330 + Math.sin(idx * 0.5) * 24),
  }));

  return {
    live: false,
    fetchedAt: new Date().toISOString(),
    availableVersions: ["9.3.0", "9.2.1", "9.2.0", "9.1.0"],
    filters: { days, platform: "android", version: null },
    source: {
      projectId: PROJECT,
      crashlyticsDataset: "firebase_crashlytics",
      analyticsDataset: "analytics_216282959",
      performanceDataset: "firebase_performance",
    },
    crashlytics: {
      crashFreeUsersPct: 99.23,
      crashFreeReliable: true,
      affectedUsers7d: 1087,
      crashes7d: 1432,
      issuesOpen: 26,
      trend: crashTrend,
      platformTrend: {
        android: crashTrend.map(r => ({ ...r, crashes: Math.round(r.crashes * 0.65), affectedUsers: Math.round(r.affectedUsers * 0.65) })),
        ios:     crashTrend.map(r => ({ ...r, crashes: Math.round(r.crashes * 0.35), affectedUsers: Math.round(r.affectedUsers * 0.35) })),
      },
      topIssues: [
        { id: "issue-1", title: "NullPointerException", subtitle: "RaceResultsFragment.onResume", platform: "android", crashCount: 312, affectedUsers: 241, lastSeen: isoDay(-1), version: "9.3.0" },
        { id: "issue-2", title: "SIGABRT", subtitle: "GarageUpgradeViewController", platform: "ios", crashCount: 228, affectedUsers: 171, lastSeen: isoDay(-1), version: "9.3.0" },
        { id: "issue-3", title: "OutOfMemoryError", subtitle: "ChampionshipLeaderboardAdapter.bind", platform: "android", crashCount: 181, affectedUsers: 132, lastSeen: isoDay(-2), version: "9.2.1" },
        { id: "issue-4", title: "EXC_BAD_ACCESS", subtitle: "StoreOfferTileView.layoutSubviews", platform: "ios_china", crashCount: 94, affectedUsers: 67, lastSeen: isoDay(-1), version: "9.3.0" },
      ],
    },
    analytics: {
      dau: 184320, dauDelta: -2.8, sessions: 418540, sessionsDelta: -1.2,
      avgSessionMinutes: 18.6, retention1d: 41.3, retention7d: 22.4,
      trend: analyticsTrend,
    },
    performance: {
      coldStartMs: 2180, coldStartDelta: -120, networkP50Ms: 328, networkP95Ms: 1424,
      slowFramesPct: 4.1, frozenFramesPct: 0.9, trend: performanceTrend,
    },
    releases: [
      { app: "android",   version: "9.3.0",    rollout: 100, releasedAt: isoDay(-5), status: "watch",   notes: "Crash spike on race results flow" },
      { app: "ios",       version: "9.3.0",    rollout: 100, releasedAt: isoDay(-4), status: "healthy", notes: "Stable after first 24h" },
      { app: "ios_china", version: "9.3.0-cn", rollout: 65,  releasedAt: isoDay(-2), status: "risk",    notes: "Cold start slower on older devices" },
    ],
  };
}

// BigQuery DATE columns return a BigQueryDate object {value:'YYYY-MM-DD'}, not a plain string
function bqDateStr(v: unknown): string {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object" && v !== null && "value" in v) return String((v as Record<string, unknown>).value);
  return String(v);
}
function sanitiseVersion(v: string): string {
  return v.replace(/[^a-zA-Z0-9.\-_]/g, "").slice(0, 32);
}

async function fetchLiveData(days: number, platform: string, version: string | null): Promise<FirebaseData & { _debug?: Record<string, unknown> }> {
  const _debug: Record<string, unknown> = {};

  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    _debug.reason = "GOOGLE_SERVICE_ACCOUNT_JSON not set — returning mock data";
    return { ...buildMockData(days), _debug };
  }

  let credentials: Record<string, string>;
  try {
    credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    _debug.projectId = credentials.project_id;
    _debug.clientEmail = credentials.client_email;
  } catch (e) {
    _debug.reason = "Failed to parse GOOGLE_SERVICE_ACCOUNT_JSON: " + String(e);
    return { ...buildMockData(days), _debug };
  }

  const { BigQuery } = await import("@google-cloud/bigquery");
  const bq = new BigQuery({ projectId: credentials.project_id, credentials });

  const run = async (sql: string) => {
    const [rows] = await bq.query({ query: sql, location: "US" });
    return rows;
  };

  // ── Discover actual table names in firebase_crashlytics dataset ────────────
  let discoveredTables: string[] = [];
  let discoveredAnalyticsDataset = ANALYTICS_DATASET;
  try {
    const tableRows = await run(`
      SELECT table_name
      FROM \`${PROJECT}.firebase_crashlytics.INFORMATION_SCHEMA.TABLES\`
      ORDER BY table_name
    `);
    discoveredTables = (tableRows as Record<string, string>[]).map(r => r.table_name);
    // Don't log all tables in debug — just note the count
    _debug.crashlyticsTableCount = discoveredTables.length;
  } catch (discoverErr) {
    _debug.crashlyticsTablesError = discoverErr instanceof Error ? discoverErr.message : String(discoverErr);
  }

  // Try to discover the analytics dataset ID dynamically
  try {
    const dsRows = await run(`
      SELECT schema_name
      FROM \`${PROJECT}.INFORMATION_SCHEMA.SCHEMATA\`
      WHERE schema_name LIKE 'analytics_%'
      ORDER BY schema_name
    `);
    const datasets = (dsRows as Record<string, string>[]).map(r => r.schema_name);
    _debug.analyticsDatasets = datasets;
    if (datasets.length > 0) {
      discoveredAnalyticsDataset = `${PROJECT}.${datasets[0]}`;
    }
  } catch (dsErr) {
    _debug.analyticsDatasetsError = dsErr instanceof Error ? dsErr.message : String(dsErr);
  }

  // Resolve tables: verify our known table names exist in the discovered list, fall back to constants
  const androidBasename = "com_ea_game_pvz2_row_ANDROID";
  const iosBasename     = "com_ea_game_pvz2_IOS";
  const androidTable = discoveredTables.includes(androidBasename)
    ? `${PROJECT}.firebase_crashlytics.${androidBasename}`
    : ANDROID_TABLE;
  const iosTable = discoveredTables.includes(iosBasename)
    ? `${PROJECT}.firebase_crashlytics.${iosBasename}`
    : IOS_TABLE;
  _debug.resolvedAndroidTable = androidTable;
  _debug.resolvedIosTable = iosTable;
  _debug.androidTableFound = discoveredTables.includes(androidBasename);
  _debug.iosTableFound = discoveredTables.includes(iosBasename);

  // Determine which tables to query
  const tables: Array<{ table: string; platform: "android" | "ios" }> = [];
  if (platform === "android" || platform === "all") tables.push({ table: androidTable, platform: "android" });
  if (platform === "ios"     || platform === "all") tables.push({ table: iosTable,     platform: "ios"     });

  const versionClause = version ? `AND application.display_version = '${sanitiseVersion(version)}'` : "";
  const dayClause     = `event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${days} DAY)`;
  const trendDays     = Math.max(days, 14);

  // ── Run queries per platform ─────────────────────────────────────────────────
  const perPlatformResults = await Promise.all(
    tables.map(async ({ table, platform: plat }) => {
      try {
        const [summaryRows, trendRows, topIssueRows, versionRows, versionStatRows] = await Promise.all([
          // Summary
          run(`
            SELECT
              COUNTIF(is_fatal)                                                              AS crashes,
              COUNT(DISTINCT CASE WHEN is_fatal     THEN installation_uuid END)             AS affectedUsers,
              COUNT(DISTINCT CASE WHEN NOT is_fatal THEN installation_uuid END)             AS nonFatalUsers,
              COUNT(DISTINCT CASE WHEN is_fatal     THEN issue_id END)                     AS issuesOpen
            FROM \`${table}\`
            WHERE ${dayClause} ${versionClause}
          `),
          // Daily trend
          run(`
            SELECT
              DATE(event_timestamp)                                                          AS date,
              COUNTIF(is_fatal)                                                              AS crashes,
              COUNT(DISTINCT CASE WHEN is_fatal THEN installation_uuid END)                AS affectedUsers
            FROM \`${table}\`
            WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${trendDays} DAY)
            ${versionClause}
            GROUP BY date ORDER BY date ASC
          `),
          // Top issues
          run(`
            SELECT
              issue_id,
              COUNT(DISTINCT event_id)                    AS crashCount,
              COUNT(DISTINCT installation_uuid)           AS affectedUsers,
              blame_frame.file                            AS file,
              blame_frame.line                            AS line,
              ANY_VALUE(application.display_version)      AS version,
              MAX(DATE(event_timestamp))                  AS lastSeen
            FROM \`${table}\`
            WHERE ${dayClause} AND is_fatal = true ${versionClause}
            GROUP BY issue_id, blame_frame.file, blame_frame.line
            ORDER BY crashCount DESC LIMIT 10
          `),
          // Available versions
          run(`
            SELECT DISTINCT application.display_version AS version
            FROM \`${table}\`
            WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
              AND application.display_version IS NOT NULL
            ORDER BY version DESC LIMIT 30
          `),
          // Per-version crash summary for release monitoring (last 90d)
          run(`
            SELECT
              application.display_version                                                  AS version,
              COUNTIF(is_fatal)                                                            AS crashes,
              COUNT(DISTINCT CASE WHEN is_fatal THEN installation_uuid END)               AS affectedUsers,
              MIN(DATE(event_timestamp))                                                   AS firstSeen,
              MAX(DATE(event_timestamp))                                                   AS lastSeen
            FROM \`${table}\`
            WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
              AND application.display_version IS NOT NULL
            GROUP BY version
            ORDER BY lastSeen DESC, crashes DESC
            LIMIT 10
          `),
        ]);
        return { plat, summaryRows, trendRows, topIssueRows, versionRows, versionStatRows, ok: true, error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[Firebase] table ${table} error:`, msg);
        return { plat, summaryRows: [], trendRows: [], topIssueRows: [], versionRows: [], versionStatRows: [], ok: false, error: msg };
      }
    })
  );

  // ── Merge results ────────────────────────────────────────────────────────────
  let totalCrashes = 0, affectedUsers = 0, nonFatalUsers = 0, issuesOpen = 0;
  const trendByDate      = new Map<string, { crashes: number; affectedUsers: number }>();
  const androidTrendMap  = new Map<string, { crashes: number; affectedUsers: number }>();
  const iosTrendMap      = new Map<string, { crashes: number; affectedUsers: number }>();
  const allTopIssues: FirebaseCrashIssue[] = [];
  const allVersions = new Set<string>();

  // Per-version crash summary for release monitoring
  const versionStatsByPlatform: Record<string, Map<string, { crashes: number; affectedUsers: number; firstSeen: string; lastSeen: string }>> = {
    android: new Map(),
    ios:     new Map(),
  };

  // ── Per-version active users from Analytics BQ ───────────────────────────────
  // Use combined (all platforms) count per version — version strings may differ
  // between Crashlytics (e.g. "9.2.31" iOS) and Analytics (e.g. "9.2.2" combined)
  const analyticsUsersByVersion = new Map<string, number>();
  try {
    const verRows = await run(`
      SELECT
        app_info.version                         AS version,
        COUNT(DISTINCT user_pseudo_id)           AS activeUsers
      FROM \`${discoveredAnalyticsDataset}.events_*\`
      WHERE app_info.version IS NOT NULL
      GROUP BY version
      ORDER BY activeUsers DESC
    `);
    for (const row of verRows as Record<string, unknown>[]) {
      const ver = String(row.version ?? "");
      const cnt = Number(row.activeUsers ?? 0);
      if (ver) analyticsUsersByVersion.set(ver, cnt);
    }
    _debug.analyticsVersionCount = verRows.length;
    _debug.analyticsTopVersions = verRows.slice(0, 10).map((row: Record<string, unknown>) => ({
      version: String(row.version ?? ""), activeUsers: Number(row.activeUsers ?? 0)
    }));
  } catch (e) {
    _debug.analyticsVersionError = e instanceof Error ? e.message : String(e);
  }

  _debug.platformResults = perPlatformResults.map(r => ({
    platform: r.plat,
    ok: r.ok,
    error: r.error,
    summaryRow: r.summaryRows[0] ?? null,
    trendRows: r.trendRows.length,
  }));

  for (const r of perPlatformResults) {
    if (!r.ok) continue;

    const s = (r.summaryRows[0] ?? {}) as Record<string, number>;
    totalCrashes  += Number(s.crashes       ?? 0);
    affectedUsers += Number(s.affectedUsers ?? 0);
    nonFatalUsers += Number(s.nonFatalUsers ?? 0);
    issuesOpen    += Number(s.issuesOpen    ?? 0);

    // Merged + per-platform trend maps
    const platMap = r.plat === "android" ? androidTrendMap : iosTrendMap;
    for (const row of r.trendRows as Record<string, unknown>[]) {
      const date = bqDateStr(row.date);
      const c = Number(row.crashes ?? 0), au = Number(row.affectedUsers ?? 0);
      // merged
      const cur = trendByDate.get(date) ?? { crashes: 0, affectedUsers: 0 };
      cur.crashes += c; cur.affectedUsers += au;
      trendByDate.set(date, cur);
      // per-platform
      const pc = platMap.get(date) ?? { crashes: 0, affectedUsers: 0 };
      pc.crashes += c; pc.affectedUsers += au;
      platMap.set(date, pc);
    }

    for (const row of r.topIssueRows as Record<string, unknown>[]) {
      allTopIssues.push({
        id:            String(row.issue_id),
        title:         String(row.file ?? row.issue_id).split("/").pop() ?? String(row.issue_id),
        subtitle:      `Line ${row.line ?? "?"}`,
        platform:      r.plat,
        crashCount:    Number(row.crashCount),
        affectedUsers: Number(row.affectedUsers),
        lastSeen:      bqDateStr(row.lastSeen),
        version:       row.version ? String(row.version) : undefined,
      });
    }

    for (const row of r.versionRows as Record<string, unknown>[]) {
      if (row.version) allVersions.add(String(row.version));
    }

    // Per-version stats for release monitoring
    const platKey = r.plat as "android" | "ios";
    for (const row of r.versionStatRows as Record<string, unknown>[]) {
      const v = String(row.version ?? "");
      if (!v) continue;
      versionStatsByPlatform[platKey].set(v, {
        crashes:       Number(row.crashes ?? 0),
        affectedUsers: Number(row.affectedUsers ?? 0),
        firstSeen:     bqDateStr(row.firstSeen),
        lastSeen:      bqDateStr(row.lastSeen),
      });
    }
  }

  const trend= Array.from(trendByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  const toTrendArr = (m: Map<string, { crashes: number; affectedUsers: number }>) =>
    Array.from(m.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v }));
  const platformTrend = {
    android: toTrendArr(androidTrendMap),
    ios:     toTrendArr(iosTrendMap),
  };

  allTopIssues.sort((a, b) => b.crashCount - a.crashCount);

  // ── Build real release monitoring: latest version by semver ────────────────
  const semverCmp = (a: string, b: string): number => {
    const pa = a.split(".").map(Number);
    const pb = b.split(".").map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
      if (diff !== 0) return diff;
    }
    return 0;
  };

  const buildReleases = (platKey: "android" | "ios", appKey: "android" | "ios"): FirebaseRelease[] => {
    const statsMap = versionStatsByPlatform[platKey];
    if (statsMap.size === 0) return [];

    // Pick the highest version number
    const [version, stats] = Array.from(statsMap.entries())
      .sort(([a], [b]) => semverCmp(b, a))[0];

    // Real active users from Analytics; fall back to Crashlytics affectedUsers
    const analyticsActive = analyticsUsersByVersion.get(version) ?? 0;
    const activeUsers = analyticsActive > 0 ? analyticsActive : stats.affectedUsers;

    // Crash rate = fatal crashes / total active users on this version
    const crashRatePct = activeUsers > 0 ? (stats.crashes / activeUsers) * 100 : 0;
    let status: "healthy" | "watch" | "risk";
    if (crashRatePct > 5)      status = "risk";
    else if (crashRatePct > 2) status = "watch";
    else                       status = "healthy";

    const crashRate = crashRatePct.toFixed(2);

    return [{
      app: appKey,
      version,
      rollout: 100,
      releasedAt: stats.firstSeen,
      status,
      notes: `${activeUsers.toLocaleString()} active users · ${stats.crashes.toLocaleString()} crashes · ${crashRate}% crash rate`,
    }];
  };

  const liveReleases: FirebaseRelease[] = [
    ...buildReleases("android", "android"),
    ...buildReleases("ios",     "ios"),
  ];

  // ── Crash-free rate via Firebase Analytics BigQuery export ──────────────────
  // Analytics export has all users (not just crashers), giving us a real denominator.
  // Platform filter: Analytics uses 'ANDROID' / 'IOS' in the `platform` column.
  let analyticsDataset = "N/A — not linked";
  let crashFreeUsersPct = 0;
  let crashFreeReliable = false;

  const startSuffix = new Date(Date.now() - days * 86400000)
    .toISOString().slice(0, 10).replace(/-/g, "");
  const endSuffix = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  const platformFilter = platform === "all"
    ? ""
    : `AND UPPER(platform) = '${platform === "ios" ? "IOS" : "ANDROID"}'`;

  try {
    // Query finalized daily tables
    let analyticsRows: Record<string, number>[] = [];
    try {
      const rows = await run(`
        SELECT COUNT(DISTINCT user_pseudo_id) AS totalUsers
        FROM \`${discoveredAnalyticsDataset}.events_*\`
        WHERE _TABLE_SUFFIX BETWEEN '${startSuffix}' AND '${endSuffix}'
      `);
      analyticsRows = rows as Record<string, number>[];
    } catch (eventsErr) {
      _debug.eventsTableError = eventsErr instanceof Error ? eventsErr.message : String(eventsErr);
    }
    const totalUsers = Number(analyticsRows[0]?.totalUsers ?? 0);
    _debug.analyticsTotalUsers = totalUsers;
    _debug.analyticsQuery = `${discoveredAnalyticsDataset}.events_* BETWEEN ${startSuffix} AND ${endSuffix}`;
    if (totalUsers > 0) {
      analyticsDataset = `${discoveredAnalyticsDataset.split(".")[1]} · Live`;
      crashFreeReliable = true;
      crashFreeUsersPct = +((1 - affectedUsers / totalUsers) * 100).toFixed(2);
      if (crashFreeUsersPct < 0) crashFreeUsersPct = 0;
      if (crashFreeUsersPct > 100) crashFreeUsersPct = 100;
    }
  } catch (analyticsErr) {
    const msg = analyticsErr instanceof Error ? analyticsErr.message : String(analyticsErr);
    _debug.analyticsError = msg;
    console.error("[Firebase] Analytics query failed:", msg);
  }

  // Fallback: use nonFatalUsers from Crashlytics as rough crash-free denominator
  // nonFatalUsers = users who had non-fatal (handled) exceptions — still gives a broader pool
  if (!crashFreeReliable && nonFatalUsers > 0) {
    const totalFromCrashlytics = affectedUsers + nonFatalUsers;
    crashFreeReliable = true;
    crashFreeUsersPct = +((1 - affectedUsers / totalFromCrashlytics) * 100).toFixed(2);
    analyticsDataset = "Crashlytics non-fatal estimate";
    _debug.crashFreeFallback = `affectedUsers=${affectedUsers} nonFatalUsers=${nonFatalUsers} total=${totalFromCrashlytics} result=${crashFreeUsersPct}%`;
  }

  const mock = buildMockData(trendDays);

  return {
    live: true,
    fetchedAt: new Date().toISOString(),
    availableVersions: Array.from(allVersions),
    filters: { days, platform, version },
    ...(process.env.NODE_ENV === "development" ? { _debug } : {}),
    source: {
      projectId:          credentials.project_id,
      crashlyticsDataset: "firebase_crashlytics",
      analyticsDataset,
      performanceDataset: "N/A — not linked",
    },
    crashlytics: {
      crashFreeUsersPct,
      crashFreeReliable,
      affectedUsers7d: affectedUsers,
      crashes7d:       totalCrashes,
      issuesOpen,
      trend,
      platformTrend,
      topIssues: allTopIssues.length ? allTopIssues : mock.crashlytics.topIssues,
    },
    analytics:   mock.analytics,
    performance: mock.performance,
    releases:    liveReleases.length ? liveReleases : mock.releases,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const days     = Math.min(Math.max(parseInt(searchParams.get("days") ?? "7"), 1), 90);
  const platform = ["android", "ios", "all"].includes(searchParams.get("platform") ?? "")
    ? (searchParams.get("platform") as string)
    : "android";
  const versionRaw = searchParams.get("version") ?? null;
  const version    = versionRaw ? sanitiseVersion(versionRaw) || null : null;

  const cacheKey = `${days}|${platform}|${version ?? ""}`;
  const now = Date.now();
  const cached = cacheMap.get(cacheKey);
  const bust = searchParams.has("_bust");

  if (!bust && cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({ ...cached.data, cached: true });
  }

  try {
    const data = await fetchLiveData(days, platform, version);
    cacheMap.set(cacheKey, { data, fetchedAt: now });
    return NextResponse.json({ ...data, cached: false });
  } catch (error) {
    const fallback = buildMockData(Math.max(days, 14));
    const message  = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ ...fallback, cached: false, error: message });
  }
}

