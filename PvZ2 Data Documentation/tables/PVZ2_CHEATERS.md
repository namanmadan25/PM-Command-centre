# PVZ2_CHEATERS

## Snowflake Table

`SLINGSHOT.PVZ2.PVZ2_CHEATERS`

- **Table type:** FACT (derived)
- **Grain:** One row per player per cheater code per day (multiple codes per player possible)

## Description

Daily cheater flags per player. A player can have multiple cheater codes on the same day if they trigger multiple detection rules.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Detection date |
| OSName | STRING | Operating system |
| PlayerID | STRING | Player identifier |
| Cheater_Code | STRING | Code identifying the type of cheating detected |

## Cheater Detection Rules

Codes are defined in the `CHEATER_RULE_CODE_MAPPING` table. Observed numeric codes: `101`–`115` (1xx series), `201`–`204` (2xx series), `301`–`306` (3xx series).

| Cheater_Code | Rule Category | Description |
|--------------|---------------|-------------|
| `101`–`115` | Currency / Balance | Various currency threshold and inflow violations |
| `201`–`204` | Purchase / MTX | Unvalidated or counterfeit purchase violations |
| `301`–`306` | Plant / Ownership | Counterfeit plant ownership, unlock, or progression violations |

## Source Tables

- **NEW_SKUPURCHASE** — Purchase events
- **ECOMM** — Validated transactions
- **NEW_CURRENCYADJ** — Currency adjustments
- **FACT_CURRENCYBALANCE_DAILY** — Daily currency balances
- **NEW_PLANTOWNERSHIP** — Plant ownership events
- **NEW_PLANTPROGRESSION** — Plant progression events
- **PRODUCTS_IMPORT** — Product catalog
- **PLANT_RARITY_GROUP** — Plant rarity mappings
- **CHEATER_RULE_CODE_MAPPING** — Rule definitions
- **CHEATER_THRESHOLD_VALUE** — Threshold values for detection rules

## Key Relationships

- **PlayerID** links to all other player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- To filter cheaters from analysis, use:
  ```sql
  LEFT JOIN SLINGSHOT.PVZ2.PVZ2_CHEATERS c
    ON t.PlayerID = c.PlayerID AND t.Date = c.Date
  WHERE c.Cheater_Code IS NULL
  ```
- A player may appear multiple times per day with different `Cheater_Code` values.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 8,410 | (8,410 unique) |
| CHEATER_CODE | 10,000 | 24 | `101`, `102`, `103`, `104`, `105`, `107`, `108`, `109`, `110`, `111` ... (24 total) |
