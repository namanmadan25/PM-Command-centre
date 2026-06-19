# LevelTeam

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_LEVELTEAM`

- **Raw event filter:** `st1 = 'LevelTeam'`
- **Approximate row count:** ~44.9 billion
- **Clustering:** Clustered on `date`
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| LevelGUID | STRING | Unique identifier for the level attempt |
| PlantName | STRING | Plant name (from planttypes.json) |
| RAP | BOOLEAN | Whether this plant was a Rent-a-Plant |
| Forced | BOOLEAN | Whether this plant was forced/required for the level |
| Boosted | BOOLEAN | Whether this plant was boosted |
| PlantLevel | INT | Plant upgrade level |
| MasteryLevel | INT | Plant mastery level |
| XP | INT | Shard count for the plant |
| SlotIndex | INT | Position in the plant lineup |
| CostumeID | STRING | Equipped costume identifier |
| PlayerID | STRING | Player identifier (from raw UID column) |
| LTEBonusBoost | BOOLEAN | Whether LTE bonus boost was applied |

## Key Relationships

- **LevelGUID** links to Level, LevelStats, and PowerUpUsed
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **One row per plant per level** — a level with 6 plants produces 6 rows.
- **No SessionID** column in this table.
- **PlayerID** is sourced from the raw `UID` column, not from JSON payload.
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| LEVELGUID | 10,000 | 9,926 | (9,926 unique) |
| PLANTNAME | 10,000 | 207 | (207 unique) |
| RAP | 10,000 | 2 | `False`, `True` |
| FORCED | 10,000 | 2 | `False`, `True` |
| BOOSTED | 10,000 | 2 | `False`, `True` |
| PLANTLEVEL | 10,000 | 30 | (30 unique) |
| MASTERYLEVEL | 10,000 | 75 | (75 unique) |
| XP | 10,000 | 663 | (663 unique) |
| SLOTINDEX | 10,000 | 9 | `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8` |
| COSTUMEID | 9,997 | 182 | (182 unique) |
| PLAYERID | 10,000 | 9,364 | (9,364 unique) |
| LTEBONUSBOOST | 9,953 | 2 | `0.0`, `1.0` |
