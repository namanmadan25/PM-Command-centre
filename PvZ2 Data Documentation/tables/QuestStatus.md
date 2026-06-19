# QuestStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_QUESTSTATUS`

- **Raw event filter:** `st1 = 'QuestStatus'`
- **Approximate row count:** ~44.5 billion
- **Clustering:** Clustered on date
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | Quest lifecycle action — see values below |
| TransactionID | STRING | Internal transaction identifier |
| QuestID | STRING | Identifier for the quest |
| CurrentStepIndex | INT | Current step index (0-indexed) |
| PreviousStepIndex | INT | Previous step index (-1 if not applicable) |
| QuestType | STRING | Type of quest — see values below |

## Action Values

| Action | Description |
|--------|-------------|
| `started` | Quest was started |
| `completed` | Quest was completed |
| `collected` | Quest reward was collected |
| `advanced` | Player advanced to the next quest step |
| `playclicked` | Player clicked play on a quest level |

## QuestType Values

| QuestType | Description |
|-----------|-------------|
| `LTEQuest` | Limited-time event quest |
| `DailyActivities` | Daily activities quest |
| `Epic` | Epic quest |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **TransactionID** links to CurrencyAdj for quest reward grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **CurrentStepIndex** is 0-indexed.
- **PreviousStepIndex** is `-1` when not applicable (e.g., on `started`).
- **PlayerSegments** referenced in the TDD are not extracted into this table.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,601 | (9,601 unique) |
| PLAYERID | 10,000 | 9,546 | (9,546 unique) |
| ACTION | 10,000 | 5 | `advanced`, `collected`, `completed`, `playclicked`, `started` |
| TRANSACTIONID | 301 | 301 | (301 unique) |
| QUESTID | 10,000 | 152 | (152 unique) |
| CURRENTSTEPINDEX | 10,000 | 1,349 | (1,349 unique) |
| PREVIOUSSTEPINDEX | 10,000 | 1,340 | (1,340 unique) |
| QUESTTYPE | 6,537 | 3 | `DailyActivities`, `Epic`, `LTEQuest` |
