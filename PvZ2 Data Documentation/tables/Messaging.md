# Messaging

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_MESSAGING`

- **Raw event filter:** `st1 = 'Messaging'`
- **Approximate row count:** ~44.9 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| MessageType | STRING | Type of message (e.g., push notification, in-app message) |
| Status | STRING | Message delivery/interaction status |
| DeeplinkURL | STRING | Deeplink URL associated with the message |
| ActionID | STRING | Identifier for the message action (push ID, uid, action id, or AdId depending on context) |
| TransactionID | STRING | Internal transaction identifier |
| PlacementID | STRING | Placement identifier for the message |
| MessageCategory | STRING | Category of the message |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj if a message triggers a currency grant

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- **ActionID** replaces the generic ID concept from the TDD — it represents push ID, uid, action id, or AdId depending on the message context.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,582 | (9,582 unique) |
| PLAYERID | 10,000 | 9,381 | (9,381 unique) |
| MESSAGETYPE | 10,000 | 3 | `in_game`, `notification`, `third_party` |
| STATUS | 10,000 | 8 | `click`, `clicked`, `complete`, `impression`, `impression_failed`, `load_failed`, `loaded`, `received` |
| DEEPLINKURL | 9,684 | 6 | `deeplink:joust`, `deeplink:news`, `deeplink:rift`, `external_ad`, `market:Promoted Offers`, `purchase:Spenders_No_Ads_Compensations_10gems` |
| ACTIONID | 10,000 | 42 | (42 unique) |
| TRANSACTIONID | 10,000 | 9,970 | (9,970 unique) |
| PLACEMENTID | 9,999 | 10 | `AppInit`, `LOD`, `carousel_1`, `carousel_2`, `carousel_3`, `carousel_4`, `carousel_5`, `joust`, `map`, `rift` |
| MESSAGECATEGORY | 10,000 | 3 | `LN`, `in_game`, `interstial` |
