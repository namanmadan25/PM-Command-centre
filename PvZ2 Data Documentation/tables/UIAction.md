# UIAction

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_UIACTION`

- **Raw event filter:** `st1 = 'UIAction'`
- **Approximate row count:** ~136.8 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | UI interaction type — see values below |
| ActionTarget | STRING | Target UI element (HotUI file name or UI element name) |
| ActionParam1 | STRING | Additional context parameter 1 |
| ActionParam2 | STRING | Additional context parameter 2 |
| ActionParam3 | STRING | Additional context parameter 3 |
| PreviousLevel | STRING | Last level played (note: column is named "PreviousLevel", not "LastLevelPlayed") |

## Action Values

| Action | Description |
|--------|-------------|
| `open` | UI screen opened |
| `close` | UI screen closed |
| `buttonpushed` | Button pressed |
| `tabchanged` | Tab switched |
| *(others)* | Additional action types exist |

## Key Relationships

- **SessionID** links to Session, EnteredGame, Level, SKUPurchase, CurrencyAdj
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **Largest table by row count** (~136.8B rows).
- For `open`/`close` actions, **ActionTarget** is the HotUI file name or UI screen name.
- For `buttonpushed`/`tabchanged` actions, **ActionTarget** is the UI element name.
- All ActionTarget values are **English code identifiers**, not localized display text.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,138 | (9,138 unique) |
| PLAYERID | 10,000 | 9,049 | (9,049 unique) |
| ACTION | 10,000 | 16 | `Accept`, `Close`, `Open`, `RewardDialogCloseSelected`, `RewardDialogOfferSelected`, `RewardDialogVideoSelected`, `RewardDialogVideoWatchAgain`, `buttonpushed`, `close`, `open` ... (16 total) |
| ACTIONTARGET | 10,000 | 142 | (142 unique) |
| ACTIONPARAM1 | 5,170 | 487 | (487 unique) |
| ACTIONPARAM2 | 1,501 | 244 | (244 unique) |
| ACTIONPARAM3 | 1,173 | 84 | (84 unique) |
| PREVIOUSLEVEL | 0 | 0 | (0 unique) |
