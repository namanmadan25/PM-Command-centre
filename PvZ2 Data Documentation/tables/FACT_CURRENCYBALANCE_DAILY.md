# FACT_CURRENCYBALANCE_DAILY

## Snowflake Table

`SLINGSHOT.PVZ2.FACT_CURRENCYBALANCE_DAILY`

- **Clustering:** Clustered on `Date`
- **Table type:** FACT (aggregated/derived)
- **Grain:** One row per player per currency per day

## Description

Daily currency snapshot per player. Tracks end-of-day balance, daily inflow/outflow, and percentile rank across the player population.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Snapshot date |
| Platform | STRING | `"ios"` or `"android"` |
| PlayerID | STRING | Player identifier |
| CurrencyID | STRING | Currency type (see values below) |
| Days | INT | Days since install |
| CurrentBalance | INT | End-of-day balance |
| Outflow | INT | Total negative deltas for the day |
| Inflow | INT | Total positive deltas for the day |
| Balance_Percentile_Rank | FLOAT | Percentile rank by date/platform/currency (0–100) |

### CurrencyID Values

| Value | Description |
|-------|-------------|
| `coins` | Soft currency |
| `gems` | Premium currency |
| `mints` | Mints currency |
| `sprouts` | Sprouts currency |
| `tickets` | Tickets currency |

## Source Tables

- **FACT_COMMITTED_PLAYER_DLY** — DAU base (active players per day)
- **NEW_CURRENCYADJ** — Currency balances and flows

## Key Relationships

- **PlayerID** links to all other player-level tables
- Used by **PVZ2_CHEATERS** for wallet balance cheater detection

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Only tracks 5 currencies: coins, gems, mints, sprouts, tickets.
- Excludes `ServerDelta` reason from inflow/outflow calculations.
- New players (`Days = 0`) with null balance are set to 0.
- Missing balances are filled with the most recent historical balance.
- Cross-joined with all 5 currencies so every active player has a row for each currency, even if no transactions occurred.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLATFORM | 10,000 | 2 | `android`, `ios` |
| PLAYERID | 10,000 | 9,955 | (9,955 unique) |
| CURRENCYID | 10,000 | 5 | `coins`, `gems`, `mints`, `sprouts`, `tickets` |
| DAYS | 10,000 | 2,107 | (2,107 unique) |
| CURRENTBALANCE | 9,856 | 2,778 | (2,778 unique) |
| OUTFLOW | 4,864 | 597 | (597 unique) |
| INFLOW | 4,864 | 1,254 | (1,254 unique) |
| BALANCE_PERCENTILE_RANK | 10,000 | 3,851 | (3,851 unique) |
