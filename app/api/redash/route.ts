import { NextRequest, NextResponse } from "next/server";
import { getServerSettings } from "@/lib/serverSettings";

const BASE    = process.env.REDASH_BASE_URL;
const API_KEY = process.env.REDASH_API_KEY;

// ── Types ─────────────────────────────────────────────────────────────────────
export interface RedashRow {
  date:    string;             // YYYY-MM-DD
  metrics: Record<string, number>; // all numeric columns keyed by column name
}

export interface RedashActuals {
  rows:       RedashRow[];
  columns:    string[];        // ordered list of numeric metric column names
  queryId:    number | null;
  fetchedAt:  string;
  cached:     boolean;
  error?:     string;
}

// ── Cache ─────────────────────────────────────────────────────────────────────
// Keyed by "queryId:start:end" so different ranges each get their own cache entry
const cacheMap = new Map<string, { data: RedashActuals; ts: number }>();
const CACHE_TTL   = 15 * 60 * 1000;  // 15 min — serve fresh
const CACHE_STALE = 60 * 60 * 1000;  // 1 hr  — serve stale while revalidating in background

function getCacheKey(queryId: string, start?: string, end?: string) {
  return `${queryId}:${start ?? ""}:${end ?? ""}`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function redashFetch(path: string) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Key ${API_KEY}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redash ${path} → HTTP ${res.status}`);
  return res.json();
}

/**
 * Find the query ID from the daily-revenue dashboard by inspecting its widgets.
 * The dashboard URL slug is "daily-revenue".
 */
async function resolveQueryId(): Promise<number> {
  // 1. List all dashboards, find the one with slug "daily-revenue"
  const list = await redashFetch("/api/dashboards?page_size=100");
  const results: { id: number; slug: string; name: string }[] =
    Array.isArray(list) ? list : (list.results ?? []);

  const dash = results.find(
    (d) => d.slug === "daily-revenue" || d.name?.toLowerCase().includes("daily revenue"),
  );
  if (!dash) throw new Error("Dashboard 'daily-revenue' not found in Redash");

  // 2. Fetch dashboard detail to get widgets → queries
  const detail = await redashFetch(`/api/dashboards/${dash.slug ?? dash.id}`);
  const widgets: { visualization?: { query?: { id: number; name: string } } }[] =
    detail.widgets ?? [];

  // Pick the first widget that has a query (prefer one mentioning revenue)
  const sorted = widgets
    .filter((w) => w.visualization?.query?.id)
    .sort((a, b) => {
      const aRev = a.visualization?.query?.name?.toLowerCase().includes("revenue") ? -1 : 1;
      const bRev = b.visualization?.query?.name?.toLowerCase().includes("revenue") ? -1 : 1;
      return aRev - bRev;
    });

  if (!sorted.length) throw new Error("No queries found in daily-revenue dashboard");
  return sorted[0].visualization!.query!.id;
}

/**
 * Execute query via POST /api/query_results and poll the job until done.
 * Falls back to GET /api/queries/{id}/results.json for older Redash versions.
 */
async function fetchQueryResults(queryId: number, startDate?: string, endDate?: string, gameName = "Plants vs Zombies 2"): Promise<{ rows: RedashRow[]; metricCols: string[] }> {
  const today   = endDate   ?? new Date().toISOString().slice(0, 10);
  const fyStart = startDate ?? "2026-01-01";

  // Known correct parameters for the daily-revenue dashboard query
  // (Game_name and Platform are multi-value array params)
  const knownParams = {
    "Game_name": [gameName],
    "Date":      { start: fyStart, end: today },
    "Platform":  ["Apple", "Google Play", "Facebook", "Amazon"],
  };

  let json: unknown = null;

  // 1. Try GET cached results first (fast path)
  try {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    const res   = await fetch(`${BASE}/api/queries/${queryId}/results.json`, {
      headers: { Authorization: `Key ${API_KEY}` },
      cache: "no-store",
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (res.ok) json = await res.json();
    // 404 = no cache → fall through to POST
  } catch { /* fall through */ }

  // 2. POST with known correct parameters
  if (!json) {
    console.log(`[Redash] POSTing query ${queryId} with params:`, JSON.stringify(knownParams));
    const execRes = await fetch(`${BASE}/api/queries/${queryId}/results`, {
      method: "POST",
      headers: { Authorization: `Key ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ parameters: knownParams, max_age: 3600 }),
      cache: "no-store",
    });
    if (!execRes.ok) {
      const text = await execRes.text().catch(() => "");
      throw new Error(`POST /api/queries/${queryId}/results → HTTP ${execRes.status}: ${text.slice(0, 300)}`);
    }
    const execJson = await execRes.json() as Record<string, unknown>;

    if (execJson.job) {
      const job = execJson.job as { id: string; status: number; query_result_id?: number };
      let resultId: number | null = job.query_result_id ?? null;
      for (let i = 0; i < 30 && !resultId; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const pollRes = await fetch(`${BASE}/api/jobs/${job.id}`, {
          headers: { Authorization: `Key ${API_KEY}` }, cache: "no-store",
        });
        if (pollRes.ok) {
          const p = await pollRes.json() as { job: { query_result_id?: number; status: number; error?: string } };
          if (p.job.error) throw new Error(`Redash job error: ${p.job.error}`);
          resultId = p.job.query_result_id ?? null;
        }
      }
      if (!resultId) throw new Error("Redash query timed out waiting for results");
      const rRes = await fetch(`${BASE}/api/query_results/${resultId}`, {
        headers: { Authorization: `Key ${API_KEY}` }, cache: "no-store",
      });
      if (!rRes.ok) throw new Error(`GET /api/query_results/${resultId} → HTTP ${rRes.status}`);
      json = await rRes.json();
    } else {
      json = execJson;
    }
  }

  // 3. Parse rows — shape: { query_result: { data: { columns, rows } } }
  const data = (json as Record<string, unknown>)?.query_result as Record<string, unknown> | undefined;
  const rawRows: Record<string, unknown>[] = (data?.data as Record<string, unknown>)?.rows as Record<string, unknown>[] ?? [];
  const columns: { name: string; type?: string }[] = (data?.data as Record<string, unknown>)?.columns as { name: string; type?: string }[] ?? [];

  if (!rawRows.length) {
    console.warn("[Redash] Query returned 0 rows. Columns:", columns.map(c => c.name).join(", "));
    return { rows: [], metricCols: [] };
  }

  const colNames = columns.map((c) => c.name ?? "");
  const dateCol  = colNames.find((n) => /^date$|day|period|^dt$/i.test(n)) ?? colNames[0];

  // All numeric (non-date) columns are metrics
  const metricCols = colNames.filter(n => n !== dateCol);

  console.log("[Redash] date col:", dateCol, "| metric cols:", metricCols.join(", "));

  const rows = rawRows
    .map((r): RedashRow | null => {
      const raw  = String(r[dateCol] ?? "");
      const date = raw.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
      const metrics: Record<string, number> = {};
      for (const col of metricCols) {
        metrics[col] = Math.round(Number(r[col] ?? 0) * 100) / 100;
      }
      return { date, metrics };
    })
    .filter((r): r is RedashRow => r !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  return { rows, metricCols };
}

// ── Route ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  if (!BASE || !API_KEY) {
    return NextResponse.json(
      { error: "REDASH_BASE_URL or REDASH_API_KEY not configured" },
      { status: 500 },
    );
  }

  const url = new URL(req.url);
  const { gameSettings } = await getServerSettings();
  const paramId    = url.searchParams.get("query_id") ?? gameSettings.redashQueryId ?? "";
  const startParam = url.searchParams.get("start") ?? undefined;
  const endParam   = url.searchParams.get("end")   ?? undefined;

  const cacheKey = getCacheKey(paramId, startParam, endParam);
  const now      = Date.now();
  const hit      = cacheMap.get(cacheKey);

  // Fresh cache → return immediately
  if (hit && now - hit.ts < CACHE_TTL) {
    return NextResponse.json({ ...hit.data, cached: true });
  }

  // Stale-while-revalidate: serve stale instantly, refresh in background
  if (hit && now - hit.ts < CACHE_STALE) {
    const staleData = { ...hit.data, cached: true, stale: true };
    const gameName = gameSettings.mainGameName || "Plants vs Zombies 2";
    (async () => {
      try {
        let resolvedId = paramId ? Number(paramId) : NaN;
        if (!resolvedId || isNaN(resolvedId)) resolvedId = await resolveQueryId();
        const { rows, metricCols } = await fetchQueryResults(resolvedId, startParam, endParam, gameName);
        cacheMap.set(cacheKey, {
          data: { rows, columns: metricCols, queryId: Number(paramId), fetchedAt: new Date().toISOString(), cached: false },
          ts: Date.now(),
        });
      } catch (e) {
        console.error("[Redash] Background refresh failed:", e instanceof Error ? e.message : e);
      }
    })();
    return NextResponse.json(staleData);
  }

  try {
    const gameName = gameSettings.mainGameName || "Plants vs Zombies 2";
    // Auto-discover query ID from dashboard if not configured
    let resolvedId = paramId ? Number(paramId) : NaN;
    if (!resolvedId || isNaN(resolvedId)) {
      resolvedId = await resolveQueryId();
      console.log(`[Redash] Auto-resolved query ID: ${resolvedId}`);
    }
    const { rows, metricCols } = await fetchQueryResults(resolvedId, startParam, endParam, gameName);

    const data: RedashActuals = {
      rows,
      columns:  metricCols,
      queryId:  Number(paramId),
      fetchedAt: new Date().toISOString(),
      cached:    false,
    };

    cacheMap.set(cacheKey, { data, ts: Date.now() });
    return NextResponse.json(data);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[Redash]", msg);
    return NextResponse.json(
      { rows: [], columns: [], queryId: null, fetchedAt: new Date().toISOString(), cached: false, error: msg },
      { status: 502 },
    );
  }
}
