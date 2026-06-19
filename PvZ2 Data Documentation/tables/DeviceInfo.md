# DeviceInfo

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_DEVICEINFO`

- **Raw event filter:** `st1 = 'DeviceInfo'`
- **Approximate row count:** ~2.1 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| PlayerID | STRING | Player identifier |
| DeviceID | STRING | Device identifier |
| DeviceType | STRING | Device type category |
| DeviceModel | STRING | Specific device model name |
| OSName | STRING | Operating system name |
| OSVersion | STRING | Operating system version |
| ResolutionHeight | INT | Screen resolution height in pixels |
| ResolutionWidth | INT | Screen resolution width in pixels |

## Key Relationships

- **PlayerID** links to all other player-level tables
- **DeviceID** links to Session and other device-scoped tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Sent **once per app startup** — not repeated during a session.
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 9,769 | (9,769 unique) |
| DEVICEID | 10,000 | 9,768 | (9,768 unique) |
| DEVICETYPE | 10,000 | 5 | `Android`, `android`, `iPad`, `iPhone`, `ios` |
| DEVICEMODEL | 10,000 | 2,023 | (2,023 unique) |
| OSVERSION | 10,000 | 123 | (123 unique) |
| RESOLUTIONHEIGHT | 10,000 | 85 | (85 unique) |
| RESOLUTIONWIDTH | 10,000 | 165 | (165 unique) |
