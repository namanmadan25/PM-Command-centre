# ABTesting

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_ABTESTING`

- **Raw event filter:** `st1 = 'ABTesting'`
- **Approximate row count:** ~11.3 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Placement | STRING | Experiment placement identifier |
| Status | STRING | A/B test assignment status — see values below |
| TestName | STRING | Name of the A/B test |
| Variant | STRING | Variant assigned to the player |
| SynergyID | STRING | Cross-platform Synergy identifier |
| ProfileCount | INT | Number of profiles on device |
| CurrentProfileIndex | INT | Index of current active profile |

## Status Values

| Status | Description |
|--------|-------------|
| `Applied` | Experiment variant was applied |
| `NotApplied` | Experiment variant was not applied |
| `NotApplicable` | Experiment is not applicable to this player |
| `NotStarted` | Experiment has not started |
| `impression` | Player saw the experiment content |
| `click` | Player interacted with the experiment content |

## Placement Examples

| Placement | Description |
|-----------|-------------|
| `main_experiment` | Main experiment placement |
| `calendar_events:<ID>` | Calendar event experiment |
| `thymed_events:<ID>` | Thymed event experiment |
| `AppInit` | App initialization experiment |
| `carousel_<Index>` | Carousel slot experiment |
| `map` | World map experiment |
| `rift` | Penny's Pursuit / Rift experiment |
| `joust` | Arena / Battlez experiment |
| `log` | Logging / diagnostics experiment |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- A single session can produce multiple ABTesting events for different placements.
- The `impression` and `click` statuses are typically used for UI-visible experiments (e.g., carousel placements).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PROFILECOUNT | 10,000 | 19 | `1`, `10`, `104`, `11`, `13`, `16`, `2`, `20`, `21`, `3` ... (19 total) |
| CURRENTPROFILEINDEX | 10,000 | 9,330 | (9,330 unique) |
| SESSIONID | 10,000 | 9,677 | (9,677 unique) |
| PLAYERID | 10,000 | 9,452 | (9,452 unique) |
| PLACEMENT | 10,000 | 15 | `AppInit`, `LOD`, `calendar_events`, `carousel_1`, `carousel_2`, `carousel_3`, `carousel_4`, `carousel_5`, `joust`, `lte_iterstitial` ... (15 total) |
| STATUS | 10,000 | 5 | `Applied`, `NotApplicable`, `NotApplied`, `click`, `impression` |
| TESTNAME | 4,725 | 59 | (59 unique) |
| VARIANT | 227 | 2 | `Control`, `starter_plant_duo_2_noncom_t10` |
| SYNERGYID | 9,875 | 9,350 | (9,350 unique) |
