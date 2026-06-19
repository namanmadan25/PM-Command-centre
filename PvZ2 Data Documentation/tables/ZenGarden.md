# ZenGarden

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_ZENGARDEN`

- **Raw event filter:** `st1 = 'ZenGarden'`
- **Approximate row count:** ~4.5 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| ZenGardenSessionID | STRING | Per-visit Zen Garden session identifier |
| Action | STRING | Zen Garden action — see values below |
| PlantType | STRING | Type of plant involved in the action |
| TransactionID | STRING | Internal transaction identifier |
| TimerValue | INT | Timer value associated with the action |

## Action Values

| Action | Description |
|--------|-------------|
| `water` | Player watered a plant |
| `plant` | Player planted a new plant |
| `buybee` | Player purchased a bee boost |
| `speedup` | Player sped up a timer |

Other action values may exist beyond those listed above.

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for currency costs/grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **ZenGardenSessionID** is scoped per visit — navigating away (e.g., to the Almanac) and returning creates a **new** ZenGardenSessionID.
- This means going to the Almanac from Zen Garden and back results in 2 separate Zen Garden sessions.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 8,988 | (8,988 unique) |
| PLAYERID | 10,000 | 8,879 | (8,879 unique) |
| ZENGARDENSESSIONID | 10,000 | 9,163 | (9,163 unique) |
| ACTION | 10,000 | 4 | `harvest`, `plant`, `speedup`, `water` |
| PLANTTYPE | 10,000 | 166 | (166 unique) |
| TRANSACTIONID | 10,000 | 6,547 | (6,547 unique) |
| TIMERVALUE | 10,000 | 84 | (84 unique) |
