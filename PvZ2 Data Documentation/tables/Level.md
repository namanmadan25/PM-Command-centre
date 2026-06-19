# Level

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_LEVEL`

**View:** `SLINGSHOT.PVZ2.NEW_LEVEL_VW` — same columns as the base table plus a derived `GAME_MODE` column (see below).

- **Raw event filter:** `st1 = 'Level'`
- **Approximate row count:** ~26.8 billion
- **Clustering:** Clustered on `date`
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| LevelGUID | STRING | Unique identifier for this level attempt |
| Action | STRING | Level lifecycle action — see values below |
| LevelName | STRING | Level file path (e.g. `arcade/vasebreaker_beach1.json`) |
| RentedPlant | BOOLEAN | Whether a rented plant was used |
| OpenedRAP | BOOLEAN | Whether Rent-a-Plant screen was opened |
| StartOrigin | STRING | Where the level was launched from |
| CompleteTime | TIMESTAMP | Level completion timestamp (null if 0) |
| SetStartTime | TIMESTAMP | Level start timestamp (null if 0) |
| RevID | INT | Revision identifier |

## Action Values

| Action | Description |
|--------|-------------|
| `loaded` | Level assets loaded |
| `started` | Level gameplay began |
| `won` | Level completed successfully |
| `lost` | Level failed |
| `resigned` | Player resigned from level |
| `quit` | Player quit the level |
| `restart` | Player restarted the level |
| `unknown` | Unclassified action |

## StartOrigin Values

| Value | Description |
|-------|-------------|
| `rift` | Launched from Rift |
| `joust` | Launched from Joust/Arena |
| `adventure` | Launched from Adventure mode |
| `quest` | Launched from Quests |
| `lte` | Launched from Limited Time Event |
| `lod` | Launched from Lawn of Doom |

## Key Relationships

- **LevelGUID** links to LevelTeam, LevelStats, and PowerUpUsed
- **SessionID** links to Session, EnteredGame, SKUPurchase, CurrencyAdj, UIAction
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The fields **World**, **RAP_status**, and **PreviousLevel** were removed by engineering and are no longer available.
- **LevelName** contains the JSON file path, not a display-friendly name.
- Prefer `NEW_LEVEL_VW` over the base table when you need game mode — it saves re-deriving it from `StartOrigin` / `LevelName`.

## NEW_LEVEL_VW — GAME_MODE Column

The view `SLINGSHOT.PVZ2.NEW_LEVEL_VW` adds a `GAME_MODE` column derived from `StartOrigin` and `LevelName`. Use this instead of mapping `StartOrigin` (world names) to game modes manually.

| GAME_MODE | Description |
|-----------|-------------|
| `adventure` | Adventure / story mode levels |
| `arena` | Arena (Battlez / Joust) matches |
| `dangerroom_gametime` | Danger Room mode |
| `lod` | Lawn of Doom |
| `lte_gametime` | Limited Time Events |
| `pennys` | Penny's Pursuit |
| `quest` | Quest levels |
| `vasebreaker_gametime` | Vase Breaker mode |
| `others` | Unclassified / other modes |

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,393 | (9,393 unique) |
| PLAYERID | 10,000 | 9,316 | (9,316 unique) |
| LEVELGUID | 10,000 | 9,871 | (9,871 unique) |
| ACTION | 10,000 | 7 | `loaded`, `lost`, `quit`, `restart`, `started`, `unknown`, `won` |
| LEVELNAME | 10,000 | 551 | (551 unique) |
| RENTEDPLANT | 10,000 | 2 | `False`, `True` |
| OPENEDRAP | 10,000 | 2 | `False`, `True` |
| STARTORIGIN | 9,702 | 28 | (28 unique) |
| COMPLETETIME | 3,261 | 1,967 | (1,967 unique) |
| SETSTARTTIME | 6,250 | 3,164 | (3,164 unique) |
| REVID | 10,000 | 1 | `0` |
