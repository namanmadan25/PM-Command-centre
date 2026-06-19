# LevelStats

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_LEVELSTATS`

- **Raw event filter:** `st1 = 'LevelStats'`
- **Approximate row count:** ~8.9 billion
- **Clustering:** Clustered on `date`
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| LevelGUID | STRING | Unique identifier for the level attempt |
| SunPointsSpawned | INT | Total sun points spawned during level |
| SunPointsCollected | INT | Sun points collected by player |
| SunPointsSpent | INT | Sun points spent planting |
| PlantFoodSpawned | INT | Plant food spawned during level |
| PlantFoodPurchased | INT | Plant food purchased during level |
| PlantFoodCollected | INT | Plant food collected by player |
| PlantFoodSpent | INT | Plant food used on plants |
| WavesGenerated | INT | Total zombie waves generated |
| MowersUsed | INT | Lawn mowers triggered |
| MowersRemaining | INT | Lawn mowers remaining at end |
| MowersLaunched | INT | Lawn mowers launched |
| PlantsPlanted | INT | Total plants placed on lawn |
| PlantsDestroyed | INT | Plants destroyed by zombies |
| CoinCountSpawned | INT | Coins spawned during level |
| CoinCountCollected | INT | Coins collected by player |
| SproutCountSpawned | INT | Sprouts spawned during level |
| SproutCountCollected | INT | Sprouts collected by player |
| ZombieProximityAlertCount | INT | Times zombie proximity alert triggered |
| ZombieLevel | INT | Zombie difficulty level |
| Score | INT | Level score |
| PowerUpsUsed | INT | Number of power-ups used |
| FarthestWave | INT | Farthest zombie wave reached |
| PointIncrementPerWave | INT | Score increment per wave |
| PlayerID | STRING | Player identifier (from raw UID column) |

## Key Relationships

- **LevelGUID** links to Level, LevelTeam, and PowerUpUsed
- **PlayerID** links to all player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **No SessionID** column in this table.
- **PlayerID** is sourced from the raw `UID` column, not from JSON payload.
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
- Values for coins, sprouts, and sun are **actual player-visible values** (not internal multiplied values).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| LEVELGUID | 10,000 | 10,000 | (10,000 unique) |
| SUNPOINTSSPAWNED | 10,000 | 1,355 | (1,355 unique) |
| SUNPOINTSCOLLECTED | 10,000 | 1,265 | (1,265 unique) |
| SUNPOINTSSPENT | 10,000 | 753 | (753 unique) |
| PLANTFOODSPAWNED | 10,000 | 42 | (42 unique) |
| PLANTFOODPURCHASED | 10,000 | 27 | (27 unique) |
| PLANTFOODCOLLECTED | 10,000 | 41 | (41 unique) |
| PLANTFOODSPENT | 10,000 | 67 | (67 unique) |
| WAVESGENERATED | 10,000 | 30 | (30 unique) |
| MOWERSUSED | 10,000 | 10 | `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9` |
| MOWERSREMAINING | 10,000 | 10 | `-1`, `-2`, `-3`, `-4`, `0`, `1`, `2`, `3`, `4`, `5` |
| MOWERSLAUNCHED | 10,000 | 2 | `0`, `1` |
| PLANTSPLANTED | 10,000 | 133 | (133 unique) |
| PLANTSDESTROYED | 10,000 | 113 | (113 unique) |
| COINCOUNTSPAWNED | 10,000 | 111 | (111 unique) |
| COINCOUNTCOLLECTED | 10,000 | 101 | (101 unique) |
| SPROUTCOUNTSPAWNED | 10,000 | 5 | `0`, `1`, `2`, `3`, `6` |
| SPROUTCOUNTCOLLECTED | 10,000 | 5 | `0`, `1`, `2`, `3`, `6` |
| ZOMBIEPROXIMITYALERTCOUNT | 10,000 | 31 | (31 unique) |
| ZOMBIELEVEL | 10,000 | 5 | `1`, `16`, `2`, `3`, `6` |
| SCORE | 10,000 | 1,079 | (1,079 unique) |
| POWERUPSUSED | 10,000 | 31 | (31 unique) |
| FARTHESTWAVE | 10,000 | 46 | (46 unique) |
| POINTINCREMENTPERWAVE | 10,000 | 16 | `-1`, `0`, `10`, `100`, `125`, `150`, `175`, `200`, `225`, `25` ... (16 total) |
| PLAYERID | 10,000 | 9,328 | (9,328 unique) |
