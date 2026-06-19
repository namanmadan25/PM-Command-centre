# RiftStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_RIFTSTATUS`

- **Raw event filter:** `st1 = 'RiftStatus'`
- **Approximate row count:** ~1.5 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| LevelGUID | STRING | Level GUID for the rift level |
| Action | STRING | Rift lifecycle action — see values below |
| StartDate | TIMESTAMP | Start date of the rift event |
| EndDate | TIMESTAMP | End date of the rift event |
| SelectedDifficulty | INT | Difficulty level selected by the player |
| SelectedPerk1 | STRING | First perk selected |
| SelectedPerk2 | STRING | Second perk selected |
| SelectedPerk3 | STRING | Third perk selected |
| TransactionID | STRING | Internal transaction identifier |
| ZombossAttemptCount | INT | Number of Zomboss attempts |
| ZPS | INT | Zomboss Power Score |
| PerkProgression | INT | Perk progression value |

## Action Values

| Action | Description |
|--------|-------------|
| `perkselected` | Player selected perks for the rift level |
| `levelend` | Rift level ended |
| `entered` | Player entered the rift |

## TransactionID Context

| Action | TransactionID Meaning |
|--------|-----------------------|
| `entered` | Energy spend transaction |
| `perkselected` | Gems spend transaction (or empty if free) |
| `levelend` | Reward grant transaction (or empty if no rewards) |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **LevelGUID** links to Level / LevelStats tables
- **TransactionID** links to CurrencyAdj with different context per action

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The meaning of **TransactionID** varies by action: energy spend on `entered`, gems spend on `perkselected`, and reward grants on `levelend`.
- Rift refers to the Penny's Pursuit game mode.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 7,932 | (7,932 unique) |
| PLAYERID | 10,000 | 7,727 | (7,727 unique) |
| LEVELGUID | 10,000 | 9,348 | (9,348 unique) |
| ACTION | 10,000 | 3 | `entered`, `levelend`, `perkselected` |
| STARTDATE | 10,000 | 5,520 | (5,520 unique) |
| ENDDATE | 10,000 | 2,436 | (2,436 unique) |
| SELECTEDDIFFICULTY | 10,000 | 3 | `0`, `1`, `2` |
| SELECTEDPERK1 | 6,040 | 9 | `applyconditionshrinking`, `bossbustercannon`, `mineisyours_hypnoshroom`, `moarscore`, `quickdelivery`, `shockwave`, `sunbank`, `utilitybelt_icebloom`, `utilitybelt_imppear` |
| SELECTEDPERK2 | 358 | 7 | `applyconditionshrinking`, `bossbustercannon`, `mineisyours_hypnoshroom`, `moarscore`, `shockwave`, `sunbank`, `utilitybelt_imppear` |
| SELECTEDPERK3 | 250 | 7 | `applyconditionshrinking`, `bossbustercannon`, `mineisyours_hypnoshroom`, `moarscore`, `shockwave`, `sunbank`, `utilitybelt_imppear` |
| TRANSACTIONID | 5,381 | 5,381 | (5,381 unique) |
| ZOMBOSSATTEMPTCOUNT | 10,000 | 4 | `0`, `1`, `2`, `3` |
| ZPS | 10,000 | 33 | (33 unique) |
| PERKPROGRESSION | 10,000 | 76 | (76 unique) |
