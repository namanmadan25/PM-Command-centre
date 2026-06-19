# SKUPURCHASE_VALID

## Snowflake Table

`SLINGSHOT.PVZ2.SKUPURCHASE_VALID`

- **Table type:** FACT (derived/validated)
- **Grain:** One row per validated purchase transaction

## Description

Validated MTX purchases with fraud and jailbreak filtering. Contains the same columns as NEW_SKUPURCHASE plus additional validation columns. Use this table for validated revenue analysis.

## Columns

Contains all columns from [SKUPurchase](SKUPurchase.md), plus these additional validation columns:

| Column | Type | Description |
|--------|------|-------------|
| Nimble_Localized_Revenue | FLOAT | Localized revenue from Nimble MTX import |
| Transaction_Desc | STRING | Transaction description |
| ValidTransaction | BOOLEAN | Whether the transaction passed validation checks |

## ValidTransaction Logic

A transaction is marked `TRUE` when:

**Android:**
- `VendorTransactionID` starts with `'GPA.'`
- Player is **not** jailbroken
- Transaction is **not** restored
- Matched in Nimble MTX import

**iOS:**
- Player is **not** jailbroken
- Transaction is **not** restored
- Matched in Nimble MTX import

## Source Tables

- **NEW_SKUPURCHASE** — Raw purchase events
- **NIMBLE_MTX_IMPORT** — Nimble revenue data (`LEFT JOIN` on `VendorTransactionID`)

## Key Relationships

- **PlayerID** links to all other player-level tables
- **VendorTransactionID** joins to NIMBLE_MTX_IMPORT
- Feeds into **ECOMM** view

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Only includes events where `action = 'PurchaseSuccess'` AND `MTXTransaction = TRUE`.
- Deduped by `VendorTransactionID` (keeps first occurrence by date/time).
- Use this table (or the **ECOMM** view) for validated revenue analysis instead of raw NEW_SKUPURCHASE.

## Sample Data Profile

*Based on 7,453 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 7,453 | 4,202 | (4,202 unique) |
| PLAYERID | 7,453 | 3,879 | (3,879 unique) |
| ACTION | 7,453 | 1 | `PurchaseSuccess` |
| RESULT | 0 | 0 | (0 unique) |
| SKU | 7,453 | 605 | (605 unique) |
| PRODUCTNAME | 7,453 | 476 | (476 unique) |
| MTXTRANSACTION | 7,453 | 1 | `True` |
| RESTOREDPURCHASE | 7,453 | 2 | `False`, `True` |
| TRANSACTIONID | 7,453 | 5,276 | (5,276 unique) |
| VENDORTRANSACTIONID | 7,453 | 7,453 | (7,453 unique) |
| NIMBLETRANSACTIONID | 7,453 | 7,453 | (7,453 unique) |
| MARKETSCHEDULEID | 0 | 0 | (0 unique) |
| OBJECTTYPE | 7,453 | 8 | `bundle`, `coin`, `gameupgrade`, `gem`, `iftoken`, `pinata`, `plant`, `plantxp` |
| GAMEMODE | 7,453 | 8 | `GAME_Almanac`, `GAME_Game`, `GAME_GameModeSelector`, `GAME_JoustDashboardScreen`, `GAME_MainMenu`, `GAME_Market`, `GAME_WorldMap`, `GAME_ZenGarden` |
| LOCALIZEDPRICE | 7,453 | 373 | (373 unique) |
| ORIGINALPRICE | 7,453 | 15 | `0.990000`, `1.990000`, `11.990000`, `14.990000`, `19.990000`, `2.990000`, `24.990000`, `29.990000`, `3.990000`, `4.990000` ... (15 total) |
| DOLLARAMOUNT | 7,409 | 14 | `0.99`, `1.99`, `11.99`, `14.99`, `19.99`, `2.99`, `24.99`, `29.99`, `3.99`, `4.99` ... (14 total) |
| JAILBROKEN | 7,453 | 1 | `False` |
| MARKETSCHEDULENAME | 6,522 | 21 | `AlmanacSeedOffers-Gemium Week23`, `Electric Blueberry Plant of the Week offers, sold to non-new players (W-W)`, `Evergreen  - New Player Bundles `, `Evergreen - 2022 Experimentation`, `Evergreen - Arena Player Bundles`, `Evergreen - Currency`, `Evergreen - Currency quick stores`, `Evergreen - Daily Deals`, `Evergreen - Draper offers`, `Evergreen - New Player Bundles: No-Spend` ... (21 total) |
| UIPLACEMENT | 6,757 | 21 | `Almanac`, `AlmanacFindMoreQuickStore`, `Bundles`, `CoinQuickStore`, `EventEnergyQuickStoreGreen`, `Events`, `FuelQuickStore`, `GauntletQuickStore`, `GemQuickStore`, `IFBundleQuickStore` ... (21 total) |
| TRANSACTIONCOUNT | 7,453 | 1,010 | (1,010 unique) |
| NIMBLE_LOCALIZED_REVENUE | 3,990 | 256 | (256 unique) |
| TRANSACTION_DESC | 4,012 | 4,012 | (4,012 unique) |
| VALIDTRANSACTION | 7,453 | 2 | `False`, `True` |
| SYNERGYID | 7,452 | 3,883 | (3,883 unique) |
| PERSONAID | 7,297 | 3,811 | (3,811 unique) |
