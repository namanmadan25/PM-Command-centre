# AdPlay

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_ADPLAY`

- **Raw event filter:** `st1 = 'AdPlay'`
- **Approximate row count:** ~7.3 billion
- **Clustering:** Clustered on date
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| AdType | STRING | Type of ad — see values below |
| LocationID | STRING | In-game location where the ad was triggered |
| Result | STRING | Ad playback result — see values below |
| TransactionID | STRING | Internal transaction identifier |

## Result Values

| Result | Description |
|--------|-------------|
| `Shown` | Ad was displayed to the player |
| `Closed` | Player closed the ad |
| `Clicked` | Player clicked the ad |
| `NoAds` | No ads available to show |
| `Cancelled` | Ad was cancelled |
| `Completed` | Player watched the ad to completion |

## AdType Values

| AdType | Description |
|--------|-------------|
| `rewardedvideo` | Rewarded video ad |
| `interstitial` | Interstitial ad |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for ad reward currency grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- **TransactionID** connects to CurrencyAdj to track currency rewards granted from ad completions.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,465 | (9,465 unique) |
| PLAYERID | 10,000 | 9,334 | (9,334 unique) |
| ADTYPE | 10,000 | 2 | `interstitial`, `rewardedvideo` |
| LOCATIONID | 10,000 | 30 | (30 unique) |
| RESULT | 10,000 | 6 | `Cancelled`, `Clicked`, `Closed`, `Completed`, `NoAds`, `Shown` |
| TRANSACTIONID | 10,000 | 9,890 | (9,890 unique) |
