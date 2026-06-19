# LTEStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_LTESTATUS`

- **Raw event filter:** `st1 = 'LTEStatus'`
- **Approximate row count:** ~2.8 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | LTE lifecycle action — see values below |
| LevelGUID | STRING | Level GUID for the LTE level |
| EventID | STRING | Identifier for the limited-time event |
| TransactionID | STRING | Internal transaction identifier |
| CurrentStepIndex | INT | Current step/progress index in the event |
| PreviousStepIndex | INT | Previous step index before advancement |
| EventType | STRING | Type of event |
| Difficulty | STRING | Event difficulty setting |
| TierValue | INT | Tier value within the event |

## Action Values

| Action | Description |
|--------|-------------|
| `started` | LTE event started for the player |
| `completed` | LTE event completed |
| `advanced` | Player advanced to the next step |
| `playclicked` | Player clicked play on an LTE level |
| `rewardscollected` | Player collected LTE rewards |
| `reattempted` | Player reattempted an LTE level |
| `comingsoon` | Upcoming event shown to player |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level / LevelStats tables
- **TransactionID** links to CurrencyAdj for reward currency grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **EventType**, **Difficulty**, and **TierValue** are newer fields not present in the original TDD.
- LTE = Limited-Time Event (e.g., Thymed Events, seasonal challenges).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,178 | (9,178 unique) |
| PLAYERID | 10,000 | 9,110 | (9,110 unique) |
| ACTION | 10,000 | 7 | `advanced`, `comingsoon`, `completed`, `playclicked`, `reattempted`, `rewardscollected`, `started` |
| LEVELGUID | 4,049 | 4,030 | (4,030 unique) |
| EVENTID | 10,000 | 108 | (108 unique) |
| TRANSACTIONID | 5,792 | 5,773 | (5,773 unique) |
| CURRENTSTEPINDEX | 10,000 | 12 | `0`, `1`, `10`, `12`, `2`, `3`, `4`, `5`, `6`, `7` ... (12 total) |
| PREVIOUSSTEPINDEX | 10,000 | 11 | `-1`, `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8` ... (11 total) |
| EVENTTYPE | 9,998 | 3 | `LevelThymedEvent`, `POTWThymedEvent`, `TriggeredThymedEvent` |
| DIFFICULTY | 3,751 | 2 | `Easy`, `Hard` |
| TIERVALUE | 10,000 | 2 | `-1`, `0` |
