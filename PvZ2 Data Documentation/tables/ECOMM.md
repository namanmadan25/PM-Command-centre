# ECOMM

## Snowflake Table

`SLINGSHOT.PVZ2.ECOMM` (VIEW)

- **Table type:** VIEW
- **Grain:** One row per purchase transaction

## Description

SKU-level purchase data with a `ValidTransaction` flag. Preferred table for revenue analysis.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Transaction date |
| Time | TIMESTAMP | Transaction time |
| Platform | STRING | `"ios"` or `"android"` |
| ClientVersion | STRING | Game client version |
| PvZPopCapID | STRING | Player identifier (PlayerID) |
| SynergyID | STRING | Cross-platform Synergy identifier |
| Country | STRING | Player country |
| Original | BOOLEAN | Whether this is the original purchase |
| Restored | BOOLEAN | Whether the purchase was restored |
| FirstPurchase | BOOLEAN | Whether this is the player's first purchase |
| TransactionCount | INT | Player's cumulative transaction count |
| NimbleID | STRING | Nimble player identifier |
| SKU | STRING | Store SKU identifier |
| DollarAmount | FLOAT | Transaction amount in USD |
| Type | STRING | Purchase type — see values below |
| SubType | STRING | Purchase sub-type / product name |
| Quantity | INT | Quantity purchased |
| CategoryName | STRING | Category name |
| WherePurchased | STRING | UI location of purchase — see values below |
| SchedulerSaleName | STRING | Market schedule / sale name |
| TransactionID | STRING | Unique transaction identifier |
| NimbleTransactionID | STRING | Nimble transaction identifier |
| StarlightDeviceID | STRING | Starlight device identifier |
| SessionID | VARCHAR | Session identifier |
| Partition_Date | DATE | Partition date |
| ValidTransaction | BOOLEAN | Whether the transaction is validated/legitimate |

## Type Values

| Type | Description |
|------|-------------|
| `bundle` | Bundle purchase |
| `coin` | Coin purchase |
| `gem` | Gem purchase |
| `plant` | Plant purchase |
| `plantxp` | Plant XP purchase |
| `pinata` | Pinata purchase |
| `gameupgrade` | Game upgrade purchase |
| `iftoken` | Instant Free token purchase |

## WherePurchased Values

| Value | Description |
|-------|-------------|
| `Almanac` | Almanac screen |
| `AlmanacFindMoreQuickStore` | Almanac Find More quick store |
| `Bundles` | Bundles screen |
| `CoinQuickStore` | Coin quick store |
| `EventEnergyQuickStoreGreen` | Event energy quick store |
| `Events` | Events screen |
| `FuelQuickStore` | Fuel quick store |
| `GauntletQuickStore` | Gauntlet quick store |
| `GemQuickStore` | Gem quick store |
| `IFBundleQuickStore` | IF Bundle quick store |
| `LTEStore` | LTE store |
| `Pinatas` | Pinatas screen |
| `Plants` | Plants screen |
| `Promoted Offers` | Promoted offers |
| `RentedPlantStore` | Rented plant store |
| `Resources` | Resources screen |
| `SeedChooser` | Seed chooser (in-level) |
| `Timed Offers` | Timed offers |
| `TriggeredLTE` | Triggered LTE |
| `Tutorial` | Tutorial purchase |
| `WorldPreview` | World preview screen |

## Key Relationships

- **PvZPopCapID** links to all other player-level tables
- Referenced by **FACT_COMMITTED_PLAYER_DLY** for daily/lifetime revenue

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- This is a **VIEW**, not a physical table.
- Always filter with `WHERE ValidTransaction = TRUE` for legitimate transactions.
- Preferred over querying SKUPURCHASE_VALID directly for revenue analysis.

## Sample Data Profile

*Based on 7,453 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLATFORM | 7,453 | 2 | `android`, `ios` |
| CLIENTVERSION | 7,453 | 3 | `12.8.1`, `13.0.1`, `13.1.1` |
| PVZPOPCAPID | 7,453 | 3,879 | (3,879 unique) |
| SYNERGYID | 0 | 0 | (0 unique) |
| COUNTRY | 0 | 0 | (0 unique) |
| ORIGINAL | 7,453 | 1 | `False` |
| RESTORED | 7,453 | 2 | `False`, `True` |
| FIRSTPURCHASE | 7,453 | 2 | `False`, `True` |
| TRANSACTIONCOUNT | 7,453 | 1,010 | (1,010 unique) |
| NIMBLEID | 0 | 0 | (0 unique) |
| SKU | 7,453 | 605 | (605 unique) |
| DOLLARAMOUNT | 7,409 | 14 | `0.99`, `1.99`, `11.99`, `14.99`, `19.99`, `2.99`, `24.99`, `29.99`, `3.99`, `4.99` ... (14 total) |
| TYPE | 7,453 | 8 | `bundle`, `coin`, `gameupgrade`, `gem`, `iftoken`, `pinata`, `plant`, `plantxp` |
| SUBTYPE | 7,453 | 476 | (476 unique) |
| QUANTITY | 0 | 0 | (0 unique) |
| CATEGORYNAME | 0 | 0 | (0 unique) |
| WHEREPURCHASED | 6,757 | 21 | `Almanac`, `AlmanacFindMoreQuickStore`, `Bundles`, `CoinQuickStore`, `EventEnergyQuickStoreGreen`, `Events`, `FuelQuickStore`, `GauntletQuickStore`, `GemQuickStore`, `IFBundleQuickStore` ... (21 total) |
| SCHEDULERSALENAME | 6,522 | 21 | `AlmanacSeedOffers-Gemium Week23`, `Electric Blueberry Plant of the Week offers, sold to non-new players (W-W)`, `Evergreen  - New Player Bundles `, `Evergreen - 2022 Experimentation`, `Evergreen - Arena Player Bundles`, `Evergreen - Currency`, `Evergreen - Currency quick stores`, `Evergreen - Daily Deals`, `Evergreen - Draper offers`, `Evergreen - New Player Bundles: No-Spend` ... (21 total) |
| TRANSACTIONID | 7,453 | 7,453 | (7,453 unique) |
| NIMBLETRANSACTIONID | 7,453 | 7,453 | (7,453 unique) |
| STARLIGHTDEVICEID | 0 | 0 | (0 unique) |
| SESSIONID | 7,453 | 4,202 | (4,202 unique) |
| VALIDTRANSACTION | 7,453 | 2 | `False`, `True` |
