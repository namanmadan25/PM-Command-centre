# Calendar

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_CALENDAR`

- **Raw event filter:** `st1 = 'Calendar'`
- **Approximate row count:** ~2.0 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| CalendarID | STRING | Identifier for the calendar |
| Action | STRING | Calendar action — see values below |
| ClaimedIndex | INT | 0-based index of the claimed reward; -1 if not claimed |
| TransactionID | STRING | Internal transaction identifier |
| Is2xReward | BOOLEAN | Whether the claimed reward was doubled |
| CalendarName | VARCHAR | Display name of the calendar |

## Action Values

| Action | Description |
|--------|-------------|
| `started` | Calendar was opened / started |
| `completed` | All calendar rewards have been claimed |
| `claimed` | A calendar reward was claimed |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for currency rewards from claims

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **TransactionID** is only set when `Action = 'claimed'`.
- **Is2xReward** and **CalendarName** are newer fields not present in the original TDD.
- **ClaimedIndex** is 0-based; the value is `-1` when the action is not a claim.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,242 | (9,242 unique) |
| PLAYERID | 10,000 | 9,234 | (9,234 unique) |
| CALENDARID | 10,000 | 97 | (97 unique) |
| ACTION | 10,000 | 3 | `claimed`, `completed`, `started` |
| CLAIMEDINDEX | 10,000 | 31 | (31 unique) |
| TRANSACTIONID | 8,719 | 8,324 | (8,324 unique) |
| IS2XREWARD | 8,710 | 2 | `0.0`, `1.0` |
| CALENDARNAME | 10,000 | 40 | (40 unique) |
