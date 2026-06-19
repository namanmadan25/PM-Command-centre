# CurrencyAdj

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_CURRENCYADJ`

- **Raw event filter:** `st1 = 'CurrencyAdj'`
- **Approximate row count:** ~94 billion
- **Clustering:** Clustered on `date`
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| CurrencyID | STRING | Type of currency adjusted — see values below |
| LevelGUID | STRING | Level attempt identifier (if adjustment occurred during a level) |
| CurrentBalance | INT | Balance after adjustment |
| Delta | INT | Change amount (positive = gain, negative = spend) |
| TransactionID | STRING | Associated transaction identifier |
| Reason | STRING | Code-level reason for adjustment (unique per code location) |
| AdjustParam1 | STRING | Additional context parameter 1 |
| AdjustParam2 | STRING | Additional context parameter 2 |

## CurrencyID Values

| CurrencyID | Description |
|------------|-------------|
| `coins` | In-game coins |
| `gems` | Premium gems |
| `tickets` | Arena/Joust tickets |
| `mints` | Mint currency (Arena seasons) |
| `sprouts` | Sprout currency |
| `pennyfuel` | Penny's Pursuit fuel |
| `pennytech` | Penny tech currency |
| `zombosssignal` | Zomboss signal currency |
| `seasoncrowns` | Season crowns currency |
| `energy_blue` | Blue energy (event currency) |
| `energy_green` | Green energy (event currency) |
| `energy_pink` | Pink energy (event currency) |
| `ltecurrency_zombosseum` | Zombosseum LTE currency |
| `powerup` | Power-up inventory |
| `PlantXP` | Plant experience points |
| `PlantLevel` | Plant level (adjusted as currency) |
| `PlantMasterLevel` | Plant mastery level (adjusted as currency) |

## Key Relationships

- **SessionID** links to Session, EnteredGame, Level, SKUPurchase, UIAction
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level, LevelTeam, LevelStats
- **TransactionID** links to SKUPurchase for purchase-driven adjustments

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **Largest table** by data volume (~94B rows).
- Uses **ClientTime** instead of ActionTime for the Date column derivation (unlike most other tables).
- **Reason** is unique per code location — it identifies the specific game code path that triggered the adjustment.
- **OriginalDelta** and **OriginalOperation** are present in the raw JSON but are **not extracted** into this table.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 8,308 | (8,308 unique) |
| PLAYERID | 10,000 | 8,194 | (8,194 unique) |
| CURRENCYID | 9,963 | 17 | `PlantLevel`, `PlantMasterLevel`, `PlantXP`, `coins`, `energy_blue`, `energy_green`, `energy_pink`, `gems`, `ltecurrency_zombosseum`, `mints` ... (17 total) |
| LEVELGUID | 7,064 | 6,946 | (6,946 unique) |
| CURRENTBALANCE | 10,000 | 5,771 | (5,771 unique) |
| DELTA | 10,000 | 154 | (154 unique) |
| TRANSACTIONID | 9,996 | 9,934 | (9,934 unique) |
| REASON | 9,998 | 55 | (55 unique) |
| ADJUSTPARAM1 | 5,939 | 67 | (67 unique) |
| ADJUSTPARAM2 | 6,733 | 273 | (273 unique) |
