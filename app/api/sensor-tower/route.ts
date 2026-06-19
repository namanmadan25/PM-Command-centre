import { NextResponse } from "next/server";
import { getServerSettings } from "@/lib/serverSettings";
import type { STSalesRow, STAppData, STData } from "@/lib/sensor-tower-types";
export type { STSalesRow, STAppData, STData } from "@/lib/sensor-tower-types";

const TOKEN = process.env.SENSOR_TOWER_API_TOKEN;
const BASE  = "https://api.sensortower.com/v1";

// ── App IDs (defaults — overridden by settings.json at runtime) ───────────────
const PVZ2_IOS_DEFAULT     = "597986893";
const PVZ2_ANDROID_DEFAULT = "com.ea.game.pvz2_row";

// ── Cache ─────────────────────────────────────────────────────────────────────
let cache: { data: STData; ts: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000;

// ── Helpers ───────────────────────────────────────────────────────────────────
function dateRange(days = 30) {
  const end = new Date();
  end.setDate(end.getDate() - 2); // ST has ~2 day lag
  const start = new Date(end.getTime() - (days - 1) * 86_400_000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

type AndroidRow = { aid: string; c: string;  d: string; u: number; r: number };
type IosRow     = { aid: number; cc: string; d: string; au: number; ar: number; iu: number; ir: number };

function groupAndroid(raw: AndroidRow[]): Map<string, STSalesRow[]> {
  const byApp = new Map<string, Map<string, STSalesRow>>();
  for (const row of raw) {
    // Don't filter by country — some apps only return per-country rows (no WW aggregate)
    const appId = row.aid;
    const date  = row.d.slice(0, 10);
    if (!byApp.has(appId)) byApp.set(appId, new Map());
    const dayMap = byApp.get(appId)!;
    const cur = dayMap.get(date) ?? { date, downloads: 0, revenue: 0 };
    cur.downloads += (row.u ?? 0);
    cur.revenue   += Math.round((row.r ?? 0) / 100);
    dayMap.set(date, cur);
  }
  const result = new Map<string, STSalesRow[]>();
  byApp.forEach((dayMap, appId) =>
    result.set(appId, Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))));
  return result;
}

function groupIos(raw: IosRow[]): Map<string, STSalesRow[]> {
  const byApp = new Map<string, Map<string, STSalesRow>>();
  for (const row of raw) {
    // Don't filter by country — some apps only return per-country rows (no WW aggregate)
    const appId = String(row.aid);
    const date  = row.d.slice(0, 10);
    if (!byApp.has(appId)) byApp.set(appId, new Map());
    const dayMap = byApp.get(appId)!;
    const cur = dayMap.get(date) ?? { date, downloads: 0, revenue: 0 };
    cur.downloads += (row.au ?? 0);
    cur.revenue   += Math.round(((row.ir ?? 0) + (row.ar ?? 0)) / 100);
    dayMap.set(date, cur);
  }
  const result = new Map<string, STSalesRow[]>();
  byApp.forEach((dayMap, appId) =>
    result.set(appId, Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date))));
  return result;
}

async function fetchPlatform(platform: "ios" | "android", ids: string[], start: string, end: string) {
  // No countries filter — ST only returns WW aggregate for owned apps; competitor data comes per-country.
  // We sum all country rows ourselves in groupIos/groupAndroid.
  const url = `${BASE}/${platform}/sales_report_estimates?app_ids=${ids.join(",")}&date_granularity=daily&start_date=${start}&end_date=${end}&auth_token=${TOKEN}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "PvZ2-PM-CC/1.0" }, cache: "no-store" });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.status.toString());
      console.error(`[sensor-tower] ${platform} fetch failed (${res.status}): ${errText.slice(0, 200)}`);
      return [];
    }
    const raw = await res.json();
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    console.error(`[sensor-tower] ${platform} fetch error:`, e);
    return [];
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function GET(req: Request) {
  if (!TOKEN) return NextResponse.json({ error: "SENSOR_TOWER_API_TOKEN not set" }, { status: 500 });

  // Debug mode: ?debug=1 — returns raw ST response for a single app to diagnose zero data
  const url = new URL(req.url);
  if (url.searchParams.get("debug") === "1") {
    const { start, end } = dateRange(7);
    const testId = url.searchParams.get("id") ?? "597986893"; // default: PvZ2 iOS
    const platform = (url.searchParams.get("platform") ?? "ios") as "ios" | "android";
    const debugUrl = `${BASE}/${platform}/sales_report_estimates?app_ids=${testId}&date_granularity=daily&start_date=${start}&end_date=${end}&auth_token=${TOKEN}`;
    const res = await fetch(debugUrl, { headers: { "User-Agent": "PvZ2-PM-CC/1.0" }, cache: "no-store" });
    const body = await res.json().catch(() => res.text());
    return NextResponse.json({ status: res.status, url: debugUrl.replace(TOKEN!, "***"), body });
  }

  if (url.searchParams.get("bust") === "1") cache = null;

  if (cache && Date.now() - cache.ts < CACHE_TTL) {
    return NextResponse.json({ ...cache.data, cached: true });
  }

  const { gameSettings, competitors } = await getServerSettings();
  const PVZ2_IOS     = gameSettings.gameIosId     || PVZ2_IOS_DEFAULT;
  const PVZ2_ANDROID = gameSettings.gameAndroidId || PVZ2_ANDROID_DEFAULT;

  // Build competitor list from settings.json (only enabled ones with valid IDs)
  const activeComps = (competitors ?? []).filter(c => c.enabled && (c.iosId || c.androidId));

  const { start, end } = dateRange(30);

  // Collect all IDs across PvZ2 + competitors
  const allIos     = [PVZ2_IOS, ...activeComps.map(c => c.iosId).filter(Boolean) as string[]];
  const allAndroid = [PVZ2_ANDROID, ...activeComps.map(c => c.androidId).filter(Boolean) as string[]];

  // ST accepts max ~50 IDs per request; chunk if needed
  async function fetchAll(platform: "ios" | "android", ids: string[]) {
    const CHUNK = 50;
    const chunks = [];
    for (let i = 0; i < ids.length; i += CHUNK) chunks.push(ids.slice(i, i + CHUNK));
    const results = await Promise.all(chunks.map(ch => fetchPlatform(platform, ch, start, end)));
    return results.flat();
  }

  const [iosRaw, androidRaw] = await Promise.all([
    fetchAll("ios",     allIos),
    fetchAll("android", allAndroid),
  ]);

  const iosMap     = groupIos(iosRaw);
  const androidMap = groupAndroid(androidRaw);

  // Merge rows for multiple IDs → sum by date
  function mergeRows(rowSets: STSalesRow[][]): STSalesRow[] {
    const byDate = new Map<string, STSalesRow>();
    for (const rows of rowSets) {
      for (const r of rows) {
        const cur = byDate.get(r.date) ?? { date: r.date, downloads: 0, revenue: 0 };
        cur.downloads += r.downloads;
        cur.revenue   += r.revenue;
        byDate.set(r.date, cur);
      }
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }

  function buildApp(name: string, iosIds: string[], androidIds: string[]): STAppData {
    const ios     = mergeRows(iosIds.map(id => iosMap.get(id) ?? []));
    const android = mergeRows(androidIds.map(id => androidMap.get(id) ?? []));
    return { id: iosIds[0], name, ios, android };
  }

  const data: STData = {
    mainGame:    buildApp("Plants vs Zombies 2", [PVZ2_IOS], [PVZ2_ANDROID]),
    competitors: activeComps.map(c => buildApp(c.name, c.iosId ? [c.iosId] : [], c.androidId ? [c.androidId] : [])),
    fetchedAt:   new Date().toISOString(),
    cached:      false,
  };

  cache = { data, ts: Date.now() };
  const res = NextResponse.json(data);
  res.headers.set("Cache-Control", "private, max-age=300");
  return res;
}
