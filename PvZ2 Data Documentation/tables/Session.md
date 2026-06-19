# Session

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_SESSION`

- **Raw event filter:** `st1 = 'Session'`
- **Approximate row count:** ~15 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PvZPopCapID | STRING | Player identifier (this is PlayerID, aliased) |
| Action | STRING | Session lifecycle action — see values below |
| DeviceID | STRING | Device identifier |
| ProductVersion | STRING | Game version string |
| DeviceCountry | STRING | Country derived from device settings |
| NimbleCountry | STRING | Country from Nimble service |
| Language | STRING | Player language setting |
| SynergyID | VARCHAR | Cross-platform Synergy identifier |
| PersonaID | VARCHAR | EA Persona identifier |
| ProfileCreatedDate | DATE | Profile creation date (converted from unix epoch) |
| ProfAgeDays | INT | Days since profile creation |
| ProfileCount | INT | Number of profiles on device |

## Action Values

| Action | Description |
|--------|-------------|
| `start` | New session started |
| `pause` | App moved to background |
| `resume` | App returned to foreground |
| `boot_start` | App cold start / boot |

## Key Relationships

- **SessionID** links to other per-session tables (EnteredGame, Level, SKUPurchase, CurrencyAdj, UIAction)
- **PvZPopCapID** is the player key across all tables (same as PlayerID elsewhere)

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The PlayerID column is named **PvZPopCapID** in this table.
- Filter `LENGTH(PvZPopCapID) > 30` to remove junk/invalid player IDs.
- A 60-second heartbeat ping is sent during active sessions.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,631 | (9,631 unique) |
| PVZPOPCAPID | 10,000 | 9,430 | (9,430 unique) |
| ACTION | 10,000 | 4 | `boot_start`, `pause`, `resume`, `start` |
| DEVICEID | 10,000 | 9,428 | (9,428 unique) |
| DEVICECOUNTRY | 9,999 | 116 | (116 unique) |
| NIMBLECOUNTRY | 9,431 | 134 | (134 unique) |
| LANGUAGE | 10,000 | 6 | `de`, `en`, `es`, `fr`, `it`, `pt` |
| SYNERGYID | 9,904 | 9,345 | (9,345 unique) |
| PERSONAID | 9,307 | 8,834 | (8,834 unique) |
| PROFILECREATEDDATE | 9,820 | 1,854 | (1,854 unique) |
| PROFAGEDAYS | 9,820 | 1,847 | (1,847 unique) |
| PROFILECOUNT | 9,995 | 17 | `0.0`, `1.0`, `10.0`, `11.0`, `12.0`, `14.0`, `15.0`, `2.0`, `20.0`, `21.0` ... (17 total) |
