# OfferFunnel

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_OFFERFUNNEL`

- **Raw event filter:** `st1 = 'OfferFunnel'`
- **Approximate row count:** ~34.1 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | Offer funnel action — see values below |
| CurrencyID | STRING | Currency identifier associated with the offer |
| Amount | STRING | Amount of currency or value in the offer |
| Location | STRING | In-game location where the offer was shown |
| SKU | STRING | Store SKU identifier |
| ProductName | STRING | Display name of the product |
| ActionParam1 | STRING | Additional action parameter |
| TransactionID | STRING | Internal transaction identifier |
| MarketScheduleName | STRING | Name of the market schedule |

## Action Values

| Action | Description |
|--------|-------------|
| `OfferShown` | Offer was displayed to the player |
| `OfferClicked` | Player clicked / interacted with the offer |

## CurrencyID Values (Offer Currency Type)

| CurrencyID | Description |
|------------|-------------|
| `Ad` | Ad-rewarded offer |
| `Coins` | Coin-priced offer |
| `Free` | Free offer |
| `Gems` | Gem-priced offer |
| `LTECurrency` | LTE currency-priced offer |
| `MTX` | Real-money (microtransaction) offer |
| `Mints` | Mint-priced offer |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **SKU** links to SKUPurchase for purchase completion tracking
- **TransactionID** links to CurrencyAdj for currency grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- This table tracks the offer impression and click funnel, upstream of SKUPurchase.
- **Amount** is stored as STRING to accommodate various currency format representations.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 8,506 | (8,506 unique) |
| PLAYERID | 10,000 | 8,327 | (8,327 unique) |
| ACTION | 10,000 | 2 | `OfferClicked`, `OfferShown` |
| CURRENCYID | 10,000 | 7 | `Ad`, `Coins`, `Free`, `Gems`, `LTECurrency`, `MTX`, `Mints` |
| AMOUNT | 10,000 | 202 | (202 unique) |
| LOCATION | 10,000 | 45 | (45 unique) |
| SKU | 10,000 | 1,450 | (1,450 unique) |
| PRODUCTNAME | 10,000 | 957 | (957 unique) |
| ACTIONPARAM1 | 9,971 | 818 | (818 unique) |
| TRANSACTIONID | 721 | 721 | (721 unique) |
| MARKETSCHEDULENAME | 9,995 | 94 | (94 unique) |
