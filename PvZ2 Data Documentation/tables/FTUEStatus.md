# FTUEStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_FTUESTATUS`

- **Raw event filter:** `st1 = 'FTUEStatus'`
- **Approximate row count:** ~3.3 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| EventName | STRING | Tutorial / FTUE milestone event name |
| LevelGUID | STRING | Level GUID if the tutorial occurs within a level |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level / LevelStats tables when the tutorial occurs in a level

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Uses **TimeOfEvent** instead of ActionTime for the Date column derivation.
- Always sent regardless of the player's "Usage sharing" opt-in setting.
- **LevelGUID** is only set if the tutorial step occurs during a level; otherwise it is null.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 7,263 | (7,263 unique) |
| PLAYERID | 10,000 | 7,149 | (7,149 unique) |
| EVENTNAME | 10,000 | 50 | (50 unique) |
| LEVELGUID | 8,258 | 7,768 | (7,768 unique) |
