# PlayerInfo

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_PLAYERINFO`

- **Raw event filter:** `st1 = 'PlayerInfo'`
- **Approximate row count:** ~2.2 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| PlayerID | STRING | Player identifier |
| DeviceCountry | STRING | Country derived from device settings |
| NimbleCountry | STRING | Country from Nimble service |
| OriginalInstallDate | DATE | Original app install date (converted from unix epoch) |
| LastReinstallDate | DATE | Most recent reinstall date (parsed from string) |

## Key Relationships

- **PlayerID** links to all other player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Sent **once per startup**.
- For older players, **OriginalInstallDate** may not reflect the true first install date.
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- No **Language** column is extracted into this table, despite being referenced in the TDD.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 9,762 | (9,762 unique) |
| DEVICECOUNTRY | 9,999 | 127 | (127 unique) |
| NIMBLECOUNTRY | 9,481 | 136 | (136 unique) |
| ORIGINALINSTALLDATE | 10,000 | 2,133 | (2,133 unique) |
| LASTREINSTALLDATE | 9,999 | 1,425 | (1,425 unique) |
