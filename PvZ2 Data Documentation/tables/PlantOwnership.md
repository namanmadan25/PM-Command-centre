# PlantOwnership

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_PLANTOWNERSHIP`

- **Raw event filter:** `st1 = 'PlantOwnership'`
- **Approximate row count:** ~158.6 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| PlayerID | STRING | Player identifier |
| SessionID | STRING | Session identifier |
| name | STRING | Plant type name (from planttypes.json) |
| currentXP | NUMERIC | Current XP for the plant |
| level | NUMERIC | Current level of the plant |
| masteryLevel | NUMERIC | Mastery level of the plant |
| unlocked | NUMERIC | Whether the plant is unlocked (1 = unlocked) |
| xpToNext | NUMERIC | XP required to reach the next level |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **name** corresponds to PlantName in PlantProgression

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Sent at **startup** — represents a full snapshot of the player's plant inventory.
- The raw JSON Inventory field is flattened via `LATERAL FLATTEN` in the ETL.
- Only the **latest data per player per day** is kept, using `ROW_NUMBER` partitioned by `PlayerID, partition_date`, ordered by `ts DESC`, filtering to `r = 1`.
- Uses **ts** for the Date column derivation (not ActionTime).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 45 | (45 unique) |
| SESSIONID | 10,000 | 45 | (45 unique) |
| NAME | 10,000 | 225 | (225 unique) |
| CURRENTXP | 10,000 | 436 | (436 unique) |
| LEVEL | 10,000 | 20 | `-1`, `0`, `1`, `10`, `1000`, `11`, `12`, `13`, `15`, `16` ... (20 total) |
| MASTERYLEVEL | 10,000 | 15 | `-1`, `0`, `15`, `18`, `201`, `21`, `3000000`, `39`, `48`, `52` ... (15 total) |
| UNLOCKED | 10,000 | 2 | `0`, `1` |
| XPTONEXT | 10,000 | 34 | (34 unique) |
