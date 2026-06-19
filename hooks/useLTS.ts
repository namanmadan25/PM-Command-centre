"use client";

import { useState, useEffect, useCallback } from "react";
import { getCached, setCached, clearCached } from "@/lib/dataCache";

export interface LTSSummary {
  STARTED: number;
  COMPLETED: number;
  COMPLETION_RATE_PCT: number;
  REVENUE: number;
  ARPU: number;
  ARPC: number;
}

export interface LTSEventRow {
  EVENT_ID: string;
  N_DEVICE: number;
  N_RACE: number;
  N_RACE_PASS: number;
  RACE_PASS_RATE: number;
  RETENTION: number;
  REVENUE: number;
  ARPU: number;
}

export interface LTSParticipationRow {
  EVENT_DATE: string;
  PARTICIPANTS: number;
}

export interface LTSRevenueRow {
  SERIES_ID: string;
  REVENUE: number;
  N_TRANSACTIONS: number;
  AVG_REV_PER_TXN: number;
}

export interface LTSAllRunsRow {
  SERIES_ID: string;
  PARTICIPANTS: number;
  N_RACE: number;
  COMPLETERS: number;
  COMPLETION_RATE_PCT: number;
}

export interface LTSData {
  summary: LTSSummary | null;
  events: LTSEventRow[];
  participation: LTSParticipationRow[];
  revenue: LTSRevenueRow[];
  allRuns: LTSAllRunsRow[];
}

async function runSnowflake<T>(sql: string): Promise<T[]> {
  const res = await fetch("/api/snowflake", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sql }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
  return json.rows as T[];
}

export interface LTSMasterRow {
  SERIES_ID: string;
  CAR: string | null;
  CLASS: string | null;
  LTS_TYPE: string | null;
  START_DATE: string | null;
  END_DATE: string | null;
  ELIGIBLE: number;
  STARTED: number;
  COMPLETED: number;
  PARTICIPATION_PCT: number;
  COMPLETION_PCT: number;
  ORIGINAL_REVENUE: number;
  ARPU: number;
  ARPC: number;
  FLASHBACK_REVENUE: number;
  TOTAL_REVENUE_ALL_RUNS: number;
  LAST_RAN_IN_UPDATES: string | null;
}

// ── Hook: LTE Master Summary (all events) ───────────────────────────────────
export function useLTSMaster() {
  const cacheKey = "lts-master";
  const hit      = getCached<LTSMasterRow[]>(cacheKey);

  const [rows,    setRows]    = useState<LTSMasterRow[]>(hit?.data ?? []);
  const [loading, setLoading] = useState(!hit);
  const [error,   setError]   = useState<string | null>(null);
  const [tick,    setTick]    = useState(0);

  const refresh = useCallback(() => { clearCached(cacheKey); setTick(t => t + 1); }, []);

  useEffect(() => {
    if (tick === 0 && getCached(cacheKey)) return;

    setLoading(true);
    runSnowflake<Record<string, unknown>>(`
      SELECT
        lte.EventID                                                         AS SERIES_ID,
        lte.EventType                                                       AS CAR,
        lte.Difficulty                                                      AS CLASS,
        lte.EventType                                                       AS LTS_TYPE,
        MIN(lte.Date)                                                       AS START_DATE,
        MAX(lte.Date)                                                       AS END_DATE,
        COUNT(DISTINCT CASE WHEN lte.Action = 'started' THEN lte.PlayerID END) AS ELIGIBLE,
        COUNT(DISTINCT CASE WHEN lte.Action = 'started' THEN lte.PlayerID END) AS STARTED,
        COUNT(DISTINCT CASE WHEN lte.Action = 'completed' THEN lte.PlayerID END) AS COMPLETED,
        ROUND(COUNT(DISTINCT CASE WHEN lte.Action = 'started' THEN lte.PlayerID END) * 100.0
              / NULLIF(COUNT(DISTINCT lte.PlayerID), 0), 2)                 AS PARTICIPATION_PCT,
        ROUND(COUNT(DISTINCT CASE WHEN lte.Action = 'completed' THEN lte.PlayerID END) * 100.0
              / NULLIF(COUNT(DISTINCT CASE WHEN lte.Action = 'started' THEN lte.PlayerID END), 0), 2) AS COMPLETION_PCT,
        0                                                                   AS ORIGINAL_REVENUE,
        0                                                                   AS ARPU,
        0                                                                   AS ARPC,
        0                                                                   AS FLASHBACK_REVENUE,
        0                                                                   AS TOTAL_REVENUE_ALL_RUNS,
        NULL                                                                AS LAST_RAN_IN_UPDATES
      FROM SLINGSHOT.PVZ2.NEW_LTESTATUS lte
      WHERE lte.Date >= DATEADD(day, -90, CURRENT_DATE())
      GROUP BY lte.EventID, lte.EventType, lte.Difficulty
      ORDER BY START_DATE DESC
    `)
      .then(r => {
        const typed = r as unknown as LTSMasterRow[];
        setCached(cacheKey, typed);
        setRows(typed);
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  return { rows, loading, error, refresh };
}

// ── Hook: list all LTE event IDs ───────────────────────────────────────────
export function useLTSSeries() {
  const cacheKey = "lts-series-list";
  const hit      = getCached<string[]>(cacheKey);

  const [series,  setSeries]  = useState<string[]>(hit?.data ?? []);
  const [loading, setLoading] = useState(!hit);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    if (getCached(cacheKey)) { setLoading(false); return; }
    setLoading(true);
    runSnowflake<{ SERIES_ID: string }>(`
      SELECT DISTINCT EventID AS SERIES_ID
      FROM SLINGSHOT.PVZ2.NEW_LTESTATUS
      WHERE Date >= DATEADD(day, -90, CURRENT_DATE())
      ORDER BY SERIES_ID
    `)
      .then(rows => {
        const ids = rows.map(r => r.SERIES_ID);
        setCached(cacheKey, ids);
        setSeries(ids);
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { series, loading, error };
}

// ── Hook: full LTE data for a selected event ─────────────────────────────────
export function useLTS(seriesId: string | null) {
  const cacheKey = seriesId ? `lts-detail-${seriesId}` : null;
  const hit      = cacheKey ? getCached<LTSData>(cacheKey) : null;

  const [data,    setData]    = useState<LTSData | null>(hit?.data ?? null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [tick,    setTick]    = useState(0);

  const refresh = useCallback(() => {
    if (cacheKey) clearCached(cacheKey);
    setTick(t => t + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    if (!seriesId) { setData(null); return; }

    const key = `lts-detail-${seriesId}`;
    if (tick === 0 && getCached(key)) { setData(getCached<LTSData>(key)!.data); return; }

    const safe = seriesId.replace(/[^A-Za-z0-9_\-]/g, "");
    setLoading(true);
    setError(null);

    Promise.allSettled([
      // Q1: Summary — started, completed, completion rate
      runSnowflake<Record<string, unknown>>(`
        SELECT
          COUNT(DISTINCT CASE WHEN Action = 'started' THEN PlayerID END)      AS STARTED,
          COUNT(DISTINCT CASE WHEN Action = 'completed' THEN PlayerID END)    AS COMPLETED,
          ROUND(COUNT(DISTINCT CASE WHEN Action = 'completed' THEN PlayerID END) * 100.0
                / NULLIF(COUNT(DISTINCT CASE WHEN Action = 'started' THEN PlayerID END), 0), 2) AS COMPLETION_RATE_PCT,
          0 AS REVENUE,
          0 AS ARPU,
          0 AS ARPC
        FROM SLINGSHOT.PVZ2.NEW_LTESTATUS
        WHERE EventID = '${safe}'
      `),
      // Q2: Per-step stats (mapped to event rows interface)
      runSnowflake<Record<string, unknown>>(`
        SELECT
          CurrentStepIndex                                                       AS EVENT_ID,
          COUNT(DISTINCT PlayerID)                                               AS N_DEVICE,
          COUNT(DISTINCT CASE WHEN Action = 'playclicked' THEN LevelGUID END)    AS N_RACE,
          COUNT(DISTINCT CASE WHEN Action = 'advanced' THEN PlayerID END)        AS N_RACE_PASS,
          ROUND(COUNT(DISTINCT CASE WHEN Action = 'advanced' THEN PlayerID END) * 1.0
                / NULLIF(COUNT(DISTINCT PlayerID), 0), 4)                        AS RACE_PASS_RATE,
          0                                                                      AS RETENTION,
          0                                                                      AS REVENUE,
          0                                                                      AS ARPU
        FROM SLINGSHOT.PVZ2.NEW_LTESTATUS
        WHERE EventID = '${safe}'
        GROUP BY CurrentStepIndex
        ORDER BY CurrentStepIndex ASC
      `),
      // Q3: Daily participation
      runSnowflake<Record<string, unknown>>(`
        SELECT
          Date                              AS EVENT_DATE,
          COUNT(DISTINCT PlayerID)          AS PARTICIPANTS
        FROM SLINGSHOT.PVZ2.NEW_LTESTATUS
        WHERE EventID = '${safe}'
          AND Action = 'started'
        GROUP BY Date
        ORDER BY Date ASC
      `),
      // Q4: Revenue from ECOMM during the event (LTE store purchases)
      runSnowflake<Record<string, unknown>>(`
        SELECT
          '${safe}'                                                        AS SERIES_ID,
          SUM(DollarAmount)                                                AS REVENUE,
          COUNT(DISTINCT TransactionID)                                    AS N_TRANSACTIONS,
          ROUND(SUM(DollarAmount) / NULLIF(COUNT(DISTINCT TransactionID), 0), 2) AS AVG_REV_PER_TXN
        FROM SLINGSHOT.PVZ2.ECOMM
        WHERE ValidTransaction = TRUE
          AND WherePurchased IN ('LTEStore', 'TriggeredLTE', 'Events')
          AND Date BETWEEN (
            SELECT MIN(Date) FROM SLINGSHOT.PVZ2.NEW_LTESTATUS WHERE EventID = '${safe}'
          ) AND (
            SELECT MAX(Date) FROM SLINGSHOT.PVZ2.NEW_LTESTATUS WHERE EventID = '${safe}'
          )
      `),
      // Q5: All event types breakdown
      runSnowflake<Record<string, unknown>>(`
        SELECT
          EventID                                                             AS SERIES_ID,
          COUNT(DISTINCT PlayerID)                                            AS PARTICIPANTS,
          COUNT(DISTINCT CASE WHEN Action = 'playclicked' THEN LevelGUID END) AS N_RACE,
          COUNT(DISTINCT CASE WHEN Action = 'completed' THEN PlayerID END)   AS COMPLETERS,
          ROUND(COUNT(DISTINCT CASE WHEN Action = 'completed' THEN PlayerID END) * 100.0
                / NULLIF(COUNT(DISTINCT PlayerID), 0), 2)                    AS COMPLETION_RATE_PCT
        FROM SLINGSHOT.PVZ2.NEW_LTESTATUS
        WHERE EventID = '${safe}'
        GROUP BY EventID
      `),
    ])
      .then(([summaryRes, eventsRes, partRes, revRes, allRunsRes]) => {
        const summaryRows = summaryRes.status === "fulfilled" ? summaryRes.value : [];
        const eventRows   = eventsRes.status  === "fulfilled" ? eventsRes.value  : [];
        const partRows    = partRes.status    === "fulfilled" ? partRes.value    : [];
        const revRows     = revRes.status     === "fulfilled" ? revRes.value     : [];
        const allRunsRows = allRunsRes.status === "fulfilled" ? allRunsRes.value : [];

        const coreError =
          summaryRes.status === "rejected" ? summaryRes.reason?.message :
          eventsRes.status  === "rejected" ? eventsRes.reason?.message  : null;

        if (coreError) setError(coreError);

        const result: LTSData = {
          summary:       (summaryRows[0] ?? null) as unknown as LTSSummary | null,
          events:        eventRows  as unknown as LTSEventRow[],
          participation: partRows   as unknown as LTSParticipationRow[],
          revenue:       revRows    as unknown as LTSRevenueRow[],
          allRuns:       allRunsRows as unknown as LTSAllRunsRow[],
        };
        setCached(key, result);
        setData(result);
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [seriesId, tick]);

  return { data, loading, error, refresh };
}

