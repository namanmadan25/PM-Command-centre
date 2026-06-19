# RAPStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_RAPSTATUS`

- **Raw event filter:** `st1 = 'RAPStatus'`
- **Approximate row count:** ~2.1 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| LevelGUID | STRING | Level GUID where the RAP was triggered |
| Item1 | STRING | First reward item option |
| Item2 | STRING | Second reward item option |
| Item3 | STRING | Third reward item option |
| SelectedItem | STRING | Item the player selected |
| Action | STRING | RAP interaction action — see values below |
| RerollCount | INT | Number of times the player rerolled |
| TransactionID | STRING | Internal transaction identifier |

## Action Values

| Action | Description |
|--------|-------------|
| `plantrerolled` | Player rerolled the plant reward options |
| `skurerolled` | Player rerolled the SKU reward options |
| `plantselected` | Player selected a plant reward |
| `skuselected` | Player selected a SKU reward |
| `plantdeclined` | Player declined the plant reward |
| `skudeclined` | Player declined the SKU reward |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level / LevelStats tables
- **TransactionID** links to CurrencyAdj for reroll costs or reward grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- RAP = Reward After Play — the post-level reward selection screen.
- Item1, Item2, Item3 represent the three reward choices available to the player.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 7,827 | (7,827 unique) |
| PLAYERID | 10,000 | 7,600 | (7,600 unique) |
| LEVELGUID | 10,000 | 9,500 | (9,500 unique) |
| ITEM1 | 10,000 | 57 | (57 unique) |
| ITEM2 | 9,833 | 101 | (101 unique) |
| ITEM3 | 6,925 | 52 | (52 unique) |
| SELECTEDITEM | 1,094 | 148 | (148 unique) |
| ACTION | 10,000 | 4 | `initialplants`, `plantsdeclined`, `plantselected`, `plantsrerolled` |
| REROLLCOUNT | 10,000 | 108 | (108 unique) |
| TRANSACTIONID | 6,371 | 1,588 | (1,588 unique) |
