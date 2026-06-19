# PowerUpUsed

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_POWERUPUSED`

- **Raw event filter:** `st1 = 'PowerUpUsed'`
- **Approximate row count:** ~3.9 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| LevelGUID | VARCHAR | Level GUID where the power-up was used |
| PowerUp | STRING | Name / type of the power-up |
| UseCount | INT | Number of times this power-up was used in the current activation |
| AllUseCount | INT | Cumulative use count across all activations in the level |
| ActiveWave | INT | Wave number when the power-up was activated |
| TransactionID | VARCHAR | Internal transaction identifier |
| PlayerID | STRING | Player identifier (sourced from the UID column) |

## Key Relationships

- **LevelGUID** links to Level / LevelStats tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for power-up purchase costs

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- This table has **no SessionID** column.
- **PlayerID** is sourced from the **UID** column in the raw event, not the standard PlayerID field.
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- **No 14-day offline filter** is applied — all data is accepted regardless of latency.
- **UseCount** and **AllUseCount** together allow deriving the ordering and frequency of power-up usage within a level.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| LEVELGUID | 10,000 | 8,130 | (8,130 unique) |
| POWERUP | 10,000 | 9 | `BeghouledShovel`, `BeghouledShuffle`, `ButterZombie`, `Flamethrower`, `Flick`, `MoveVase`, `RevealVase`, `Snowball`, `WizardFinger` |
| USECOUNT | 10,000 | 389 | (389 unique) |
| ALLUSECOUNT | 10,000 | 400 | (400 unique) |
| ACTIVEWAVE | 10,000 | 45 | (45 unique) |
| TRANSACTIONID | 10,000 | 6,509 | (6,509 unique) |
| PLAYERID | 10,000 | 6,947 | (6,947 unique) |
