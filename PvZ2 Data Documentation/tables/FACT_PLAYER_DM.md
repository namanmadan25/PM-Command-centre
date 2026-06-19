# FACT_PLAYER_DM

## Snowflake Table

`SLINGSHOT.PVZ2.FACT_PLAYER_DM_NEW`

- **Access via VIEW:** `SLINGSHOT.PVZ2.FACT_PLAYER_DM_VW`
- **Table type:** Dimension (player-level)
- **Grain:** One row per player

## Description

Player dimension table. One row per player with install date and last access date.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| PvZPopCapID | STRING | Player identifier (PlayerID) |
| Install_Date | DATE | Earliest known install date (`MIN` of IOS and Android install dates) |
| Last_Access_Date | DATE | Most recent activity date |
| Deleted_From_Cryo | BOOLEAN | Whether the player was deleted from cryo storage |
| IOS_Install_Date | DATE | Install date on iOS platform |
| Android_Install_Date | DATE | Install date on Android platform |
| Platform | STRING | Player's primary platform (`"ios"` or `"android"`) |

## Source Tables

- **FACT_COMMITTED_PLAYER_DLY_NEW** — Derives install and last access dates from daily activity records

## Key Relationships

- **PvZPopCapID** links to all other player-level tables
- Referenced by **FACT_COMMITTED_PLAYER_DLY** for install dates

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Always use the view `FACT_PLAYER_DM_VW` for queries.
- `Install_Date` is calculated as `MIN(IOS_Install_Date, Android_Install_Date)`.
- Updated via `MERGE` (upsert pattern).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PVZPOPCAPID | 10,000 | 10,000 | (10,000 unique) |
| INSTALL_DATE | 10,000 | 444 | (444 unique) |
| LAST_ACCESS_DATE | 10,000 | 2,518 | (2,518 unique) |
| PLATFORM | 10,000 | 2 | `android`, `ios` |
| DELETED_FROM_CRYO | 10,000 | 2 | `False`, `True` |
| IOS_INSTALL_DATE | 2,692 | 319 | (319 unique) |
| ANDROID_INSTALL_DATE | 7,256 | 391 | (391 unique) |
