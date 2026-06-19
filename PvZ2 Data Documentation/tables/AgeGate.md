# AgeGate

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_AGEGATE`

- **Raw event filter:** `st1 = 'AgeGate'`
- **Approximate row count:** ~4.1 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | Age gate action — see values below |
| UnderAge | BOOLEAN | Whether the player is under the age threshold |

## Action Values

| Action | Description |
|--------|-------------|
| `showui` | Age gate UI was displayed |
| `complete` | Age gate was completed |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The age gate is shown **each app start**.
- On first launch, there is a delay between `showui` and `complete` as the player enters their birth date.
- On subsequent starts, the two events are back-to-back unless local privacy laws have changed (e.g., player moved to a different region).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,842 | (9,842 unique) |
| PLAYERID | 10,000 | 9,623 | (9,623 unique) |
| ACTION | 10,000 | 2 | `complete`, `showui` |
| UNDERAGE | 10,000 | 2 | `False`, `True` |
