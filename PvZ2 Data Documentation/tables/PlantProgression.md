# PlantProgression

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_PLANTPROGRESSION`

- **Raw event filter:** `st1 = 'PlantProgression'`
- **Approximate row count:** ~3.0 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| PlantName | STRING | Name of the plant |
| ProgressionType | STRING | Type of progression event — see values below |
| ProgressedLocation | STRING | In-game location where the progression occurred |
| OldProgress | INT | Previous progress value |
| NewProgress | INT | New progress value after the event |
| UnlockedCostume | STRING | Costume unlocked (if applicable) |
| TransactionID | STRING | Internal transaction identifier |
| Category | STRING | Plant category (from planttypes.json) |

## ProgressionType Values

| ProgressionType | Description |
|-----------------|-------------|
| `unlock` | Plant was unlocked |
| `level` | Plant leveled up |
| `masterylevel` | Plant reached a new mastery level |
| `costumeunlock` | A costume was unlocked for the plant |
| `favorite` | Plant was marked as favorite |
| `unfavorite` | Plant was unmarked as favorite |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **PlantName** corresponds to name in PlantOwnership
- **TransactionID** links to CurrencyAdj for currency costs/grants

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- **Category** is derived from planttypes.json (e.g., "premium", "gemium", "seedium").

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 7,848 | (7,848 unique) |
| PLAYERID | 10,000 | 7,690 | (7,690 unique) |
| PLANTNAME | 10,000 | 226 | (226 unique) |
| PROGRESSIONTYPE | 10,000 | 6 | `costumeunlock`, `favorite`, `level`, `masterylevel`, `unfavorite`, `unlock` |
| PROGRESSEDLOCATION | 10,000 | 11 | `Almanac`, `AlmanacFindmore`, `Award`, `SeedChooser`, `Store`, `almanac`, `init_profile`, `level_reward`, `seedChooser`, `seedchooser` ... (11 total) |
| OLDPROGRESS | 10,000 | 196 | (196 unique) |
| NEWPROGRESS | 10,000 | 196 | (196 unique) |
| UNLOCKEDCOSTUME | 176 | 60 | (60 unique) |
| TRANSACTIONID | 6,018 | 6,013 | (6,013 unique) |
| CATEGORY | 0 | 0 | (0 unique) |
