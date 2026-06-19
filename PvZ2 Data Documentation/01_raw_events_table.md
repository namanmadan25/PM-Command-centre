# Raw Events Table: SLINGSHOT.PVZ2.EVENTS_ORC_RAW

## Description

This is the **master raw table** (VIEW over `EVENTS_ORC_EXTRACT`) that receives ALL analytics events from the PvZ2 game client via the Starlight SDK. Each row contains a JSON payload in `JSON_DATA` plus metadata columns.

## Location

- **Full Path**: `SLINGSHOT.PVZ2.EVENTS_ORC_RAW` (VIEW)
- **Underlying Table**: `SLINGSHOT.PVZ2.EVENTS_ORC_EXTRACT` (BASE TABLE, clustered on `game_name, partition_date`)

## Columns

| Column | Description |
|---|---|
| `JSON_DATA` | **The event payload** — VARIANT/JSON containing all event-specific fields |
| `TS` | Unix timestamp from the client event |
| `KT_V` | SDK version string (e.g. `7.4.0-c8e4e6c`) |
| `EVENT_TYPE` | Always `evt` for custom events |
| `ST1` | **Event type name** — the key field for filtering. Values: `Session`, `Level`, `CurrencyAdj`, `SKUPurchase`, `QuestStatus`, `ABTesting`, `UIAction`, etc. |
| `ST2` | Sub-type (unused for most events) |
| `ST3` | Sub-type (unused for most events) |
| `GAME_NAME` | `PlantsVsZombies2_ANDROID_PROD` or `PlantsVsZombies2_IOS_PROD` |
| `I` | Event source. Filter with `i = 'SDK_CUSTOM'` for game analytics |
| `UID` | PlayerID (same as `json_data:PlayerID`) |
| `SESS_ID` | Session identifier from SDK level |
| `POSTED_TS` | Server-side timestamp (ms) when event was posted |
| `PARTITION_DATE` | Date partition key (DATE). **Always filter on this for performance** |
| `YEAR`, `MONTH`, `DAY`, `HOUR` | Partition date components |
| `TS_NUM` | Numeric timestamp |
| `ROW_HASH` | SHA hash for deduplication |
| `IP_ADDRESS`, `CLIENT_IP` | Network info |
| `V_MAJ`, `V_MIN`, `V_REV` | SDK version components |
| `OS`, `M`, `D` | Device OS/model info from SDK |
| `REVID` | Session revision ID |
| `APP_KEY`, `SCHEME`, `LAST_PARAM`, `TIME_STAMP`, `S`, `V`, `N`, `L`, `SU`, `TU`, `IP`, `AC`, `JB`, `C` | SDK metadata (rarely used directly) |

## How ETLs Work

All ETL queries follow this pattern:
```sql
INSERT INTO slingshot.pvz2.NEW_<TABLE>
SELECT
    -- Date handling: use client ActionTime but cap at partition_date
    CASE WHEN TO_DATE(to_timestamp(try_cast(json_data:ActionTime::string as bigint))) > partition_date
         THEN partition_date
         ELSE TO_DATE(to_timestamp(try_cast(json_data:ActionTime::string as bigint)))
    END AS Date,
    -- Extract fields from JSON
    json_data:PlayerID::string AS PlayerID,
    json_data:SessionID::varchar AS SessionID,
    -- ... event-specific fields ...
    partition_date
FROM SLINGSHOT.PVZ2.EVENTS_ORC_RAW
WHERE partition_date BETWEEN '$run_date' AND '$end_date'
  AND game_name IN ('PlantsVsZombies2_ANDROID_PROD','PlantsVsZombies2_IOS_PROD')
  AND i = 'SDK_CUSTOM'
  AND st1 = '<EventType>'
  AND partition_date - TO_DATE(to_timestamp(try_cast(json_data:ActionTime::string as bigint))) BETWEEN 0 AND 14;
  -- Accepts offline data up to 14 days old
```

## Key Points

- **Always filter on `partition_date`** for performance (table is clustered on it)
- **`st1`** determines the event type — this is how ETLs route events to the correct table
- **Offline data**: events cached on device can arrive up to 14 days late; ETLs accept this with the `BETWEEN 0 AND 14` filter
- **Date logic**: if client `ActionTime` is in the future (beyond `partition_date`), `partition_date` is used instead
- **`POSTED_TS`** is the server timestamp (milliseconds) — divide by 1000 for seconds
- If a player has **not agreed to "Usage sharing"**, analytics are not sent (exception: `FTUEStatus` is always sent)
