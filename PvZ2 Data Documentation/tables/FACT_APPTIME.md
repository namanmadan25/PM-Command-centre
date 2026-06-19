# FACT_APPTIME

## Snowflake Table

`SLINGSHOT.PVZ2.FACT_APPTIME`

- **Table type:** FACT (aggregated/derived)
- **Grain:** One row per player per day

## Description

Daily app time and session count per player. Derived directly from raw event timestamps rather than NEW_* telemetry tables.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Activity date |
| PlayerID | STRING | Player identifier |
| AppTimeMinutes | INT | Total play time in minutes |
| TotalSessions | INT | Distinct session count |
| PARTITION_DATE | DATE | Partition date |

## Source Tables

- **EVENTS_ORC_RAW** — Raw telemetry events (directly, not via NEW_* tables)

## Key Relationships

- **PlayerID** links to all other player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Session length is calculated as the time between the first and last event per `SESS_ID`.
- **Excluded events:** `MemoryInfo2`, `FPSData`, `Below20FPS` — these fire passively and would inflate app time.
- **Junk data filter:** Excludes sessions where `events_per_minute < 5` (bottom 5th percentile).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 10,000 | (10,000 unique) |
| APPTIMEMINUTES | 10,000 | 170 | (170 unique) |
| TOTALSESSIONS | 10,000 | 3 | `1`, `2`, `3` |
