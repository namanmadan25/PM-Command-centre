# Common Elements

Every `NEW_*` telemetry table includes these standard columns, derived from the ETL process:

## Standard Columns (present in ALL tables)

| Column | Type | Description |
|---|---|---|
| `Date` | DATE | Event date. Derived from client `ActionTime` (unix epoch → date). Capped at `partition_date` if ActionTime is in the future. |
| `Time` | TIME | Event time. Derived from client `ActionTime`. Falls back to `posted_ts/1000` if ActionTime is future. |
| `partition_date` | DATE | The Snowflake partition date the row was loaded. This is the ingestion date, not the event date. |
| `OSName` | STRING | Operating system: `"ios"` or `"android"`. Some tables derive this from `game_name` if missing in JSON. |
| `ProductVersion` | STRING | App version, e.g. `"13.1.1"` |
| `ClientVersionCode` | STRING | Build number, e.g. `"1045"`. iOS: CFBundleShortVersionString, Android: version code |

## Common Event Fields (present in most tables)

| Column | Type | Description |
|---|---|---|
| `SessionID` | VARCHAR | Unique session identifier (UUID). FK → `NEW_SESSION` |
| `PlayerID` | STRING | Unique player identifier (PCP ID). FK → `NEW_PLAYERINFO`. Note: some tables use alias `PvZPopCapID` |

## Fields from JSON Not Always Extracted into Tables

These fields exist in the raw `JSON_DATA` but are only extracted into certain tables:

| Field | Present In | Description |
|---|---|---|
| `ProfileCount` | NEW_ENTEREDGAME, NEW_SESSION, raw JSON | Number of player profiles |
| `CurrentProfileIndex` | Raw JSON only | Profile creation timestamp (misleadingly called "index") |
| `SynergyID` | NEW_SESSION, NEW_ENTEREDGAME, NEW_SKUPURCHASE, raw JSON | EA Synergy platform ID |
| `PersonaID` | NEW_SESSION, NEW_ENTEREDGAME, NEW_SKUPURCHASE, raw JSON | EA Persona ID |

## Date Handling Logic

All ETLs handle dates identically:
```sql
-- If client ActionTime is in the future (beyond partition_date), use partition_date instead
CASE WHEN TO_DATE(to_timestamp(try_cast(json_data:ActionTime::string as bigint))) > partition_date
     THEN partition_date
     ELSE TO_DATE(to_timestamp(try_cast(json_data:ActionTime::string as bigint)))
END AS Date
```

Some tables use `coalesce(json_data:ActionTime, ts)` to fall back to the SDK timestamp when `ActionTime` is null (e.g., DeviceInfo, AdPlay, LevelStats, LevelTeam, MemoryInfo2, Messaging).

## Important: Date Filtering Best Practice

> **Always use the `Date` column (not `partition_date`) when filtering by date.** The `Date` column reflects the actual event time from the client, while `partition_date` is the ingestion/load date and can differ from the true event date (e.g., late-arriving data). Using `Date` ensures accurate, event-time-based analysis across all tables.
