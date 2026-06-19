# SKUPurchase

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_SKUPURCHASE`

- **Raw event filter:** `st1 = 'SKUPurchase'`
- **Approximate row count:** ~7.9 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | Purchase funnel action — see values below |
| Result | STRING | Transaction result status |
| SKU | STRING | Store SKU identifier (e.g. `com.ea.pvz2.coolbundle15`) |
| ProductName | STRING | Display name of the product |
| MTXTransaction | BOOLEAN | Whether this is a real-money microtransaction |
| RestoredPurchase | BOOLEAN | Whether this is a restored/re-downloaded purchase |
| TransactionID | STRING | Internal transaction identifier |
| VendorTransactionID | STRING | App store vendor transaction identifier |
| NimbleTransactionID | STRING | Nimble service transaction identifier |
| MarketScheduleID | STRING | Market schedule identifier |
| ObjectType | STRING | Type of object purchased |
| GameMode | STRING | Game mode context of purchase |
| LocalizedPrice | STRING | Price shown to user in local currency |
| OriginalPrice | STRING | Price in base currency |
| DOLLARAMOUNT | FLOAT | Calculated: OriginalPrice if MTX, else 0 |
| JailBroken | BOOLEAN | Whether device is jailbroken |
| MarketScheduleName | STRING | Name of the market schedule |
| UIPlacement | STRING | UI location of purchase (renamed from MarketScheduleID in v11.5) |
| TransactionCount | INT | Transaction sequence count |
| SynergyID | VARCHAR | Cross-platform Synergy identifier |
| PersonaID | VARCHAR | EA Persona identifier |

## Action Values

| Action | Description |
|--------|-------------|
| `Inspected` | Player viewed the offer |
| `PurchaseStarted` | Purchase flow initiated |
| `PurchaseCancelled` | Player cancelled during purchase |
| `PurchaseSuccess` | Purchase completed successfully |
| `PurchaseFailed` | Purchase failed |
| `AdWatchComplete` | Ad watch completed (rewarded ad) |
| `AdWatchCancelled` | Ad watch cancelled |
| `Canceled` | Transaction cancelled (store-side) |
| `Error` | Transaction error |
| `Pending` | Transaction pending |
| `ServiceUnavailable` | Store service unavailable |
| `UserNotAuthorized` | User not authorized for purchase |
| `InvalidSKU` | Invalid SKU requested |
| `Unknown` | Unknown result |
| `Deferred` | Deferred transaction (e.g. Ask to Buy) |
| `ReceiptValidationFailed` | Receipt validation failed |
| `RestoreStarted` | Purchase restore initiated |
| `ZeroRestore` | Restore returned zero items |
| `RestoreFailed` | Purchase restore failed |
| `FulfillableTransactionsStarted` | Fulfillable transactions flow started |
| `FulfillableTransactionsRestarted` | Fulfillable transactions restarted |
| `PurchaseDialogClosed` | Purchase dialog closed by player |
| `PurchaseTutorialItem` | Tutorial item purchase |

## Key Relationships

- **SessionID** links to Session, EnteredGame, Level, CurrencyAdj, UIAction
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for currency changes from purchases

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **No 14-day offline filter** is applied — all data is accepted regardless of latency.
- **DOLLARAMOUNT** is a derived column: equals `OriginalPrice` when `MTXTransaction = true`, otherwise `0`.
- For validated revenue analysis, use **SKUPURCHASE_VALID** or **ECOMM** tables instead of this raw table.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 7,089 | (7,089 unique) |
| PLAYERID | 10,000 | 6,837 | (6,837 unique) |
| ACTION | 10,000 | 15 | `AdWatchCancelled`, `AdWatchComplete`, `Error`, `FulfillableTransactionsRestarted`, `FulfillableTransactionsStarted`, `Inspected`, `Pending`, `PurchaseCancelled`, `PurchaseDialogClosed`, `PurchaseFailed` ... (15 total) |
| RESULT | 93 | 8 | `Another transaction is still outstanding.`, `Can't purchase item while restore is in progress.`, `Failed to mark the transaction as granted by Nimble`, `Insufficient Funds`, `User pressed back or canceled a dialog` |
| SKU | 7,914 | 1,330 | (1,330 unique) |
| PRODUCTNAME | 7,914 | 963 | (963 unique) |
| MTXTRANSACTION | 10,000 | 2 | `False`, `True` |
| RESTOREDPURCHASE | 10,000 | 2 | `False`, `True` |
| TRANSACTIONID | 9,844 | 9,767 | (9,767 unique) |
| VENDORTRANSACTIONID | 44 | 43 | (43 unique) |
| NIMBLETRANSACTIONID | 79 | 79 | (79 unique) |
| MARKETSCHEDULEID | 3 | 1 | `Main` |
| OBJECTTYPE | 7,914 | 15 | `bundle`, `coin`, `costume`, `eventenergy`, `fuel`, `gameupgrade`, `gem`, `iftoken`, `mint`, `pinata` ... (15 total) |
| GAMEMODE | 10,000 | 8 | `GAME_Almanac`, `GAME_Game`, `GAME_GameModeSelector`, `GAME_JoustDashboardScreen`, `GAME_MainMenu`, `GAME_Market`, `GAME_WorldMap`, `GAME_ZenGarden` |
| LOCALIZEDPRICE | 7,914 | 272 | (272 unique) |
| ORIGINALPRICE | 7,914 | 159 | (159 unique) |
| DOLLARAMOUNT | 10,000 | 11 | `0.0`, `0.99`, `1.99`, `14.99`, `19.99`, `2.99`, `3.99`, `4.99`, `49.990002`, `9.99` ... (11 total) |
| JAILBROKEN | 10,000 | 1 | `False` |
| MARKETSCHEDULENAME | 7,896 | 86 | (86 unique) |
| UIPLACEMENT | 9,974 | 33 | (33 unique) |
| TRANSACTIONCOUNT | 9,997 | 382 | (382 unique) |
| SYNERGYID | 9,856 | 6,752 | (6,752 unique) |
| PERSONAID | 9,634 | 6,590 | (6,590 unique) |
