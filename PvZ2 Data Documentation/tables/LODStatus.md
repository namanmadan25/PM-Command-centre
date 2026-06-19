# LODStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_LODSTATUS`

- **Raw event filter:** `st1 = 'LODStatus'`
- **Approximate row count:** ~1.0 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| LevelGUID | STRING | Level GUID for the LOD level |
| Action | STRING | LOD lifecycle action — see values below |
| SelectedLevelName | STRING | Name of the selected level |
| CompleteCount | INT | Number of times the level has been completed |
| Item1 | STRING | First reward item |
| Item2 | STRING | Second reward item |
| Item3 | STRING | Third reward item |
| TransactionID | STRING | Internal transaction identifier |

## Action Values

| Action | Description |
|--------|-------------|
| `levelselect` | Player selected a level |
| `levelcomplete` | Player completed the level |
| `pinataselected` | Player selected a piñata reward |
| `started` | LOD event started |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level / LevelStats tables
- **TransactionID** links to CurrencyAdj for reward grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- LOD (Luck O' the Dead / Level of the Day) is a daily rotating challenge feature.
- Item1, Item2, Item3 represent the reward choices available to the player.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,235 | (9,235 unique) |
| PLAYERID | 10,000 | 9,171 | (9,171 unique) |
| LEVELGUID | 10,000 | 9,343 | (9,343 unique) |
| ACTION | 10,000 | 3 | `levelcomplete`, `pinataselected`, `started` |
| SELECTEDLEVELNAME | 10,000 | 4 | `egypt2`, `lod_064`, `lod_066`, `lod_075` |
| COMPLETECOUNT | 10,000 | 3 | `-1`, `0`, `1` |
| ITEM1 | 2,858 | 1 | `coins` |
| ITEM2 | 2,858 | 13 | `plantXP:aloe`, `plantXP:buduhboom`, `plantXP:cactus`, `plantXP:cornfetti`, `plantXP:devourbloom`, `plantXP:electricblueberry`, `plantXP:guacodile`, `plantXP:guardshroom`, `plantXP:hocus`, `plantXP:lightningreed` ... (13 total) |
| ITEM3 | 2,858 | 13 | `plantXP:bowlingbulb`, `plantXP:buduhboom`, `plantXP:cactus`, `plantXP:cornfetti`, `plantXP:devourbloom`, `plantXP:electricblueberry`, `plantXP:guacodile`, `plantXP:guardshroom`, `plantXP:hocus`, `plantXP:lightningreed` ... (13 total) |
| TRANSACTIONID | 7,239 | 3,230 | (3,230 unique) |
