# FACT_GAMESPLAYED_DAILY

## Snowflake Table

`SLINGSHOT.PVZ2.FACT_GAMESPLAYED_DAILY`

- **Table type:** FACT (aggregated/derived)
- **Grain:** One row per player per game mode per day

## Description

Daily games played by game mode per player. Counts distinct games started, won, lost, quit, and restarted.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Activity date |
| PlayerID | STRING | Player identifier |
| OSName | STRING | Operating system (`"ios"` or `"android"`) |
| ProductVersion | STRING | App version |
| Game_Mode | STRING | Derived game mode (see values below) |
| Games_Played | INT | Distinct LevelGUIDs with `action = 'started'` |
| Games_Won | INT | Games with a win outcome |
| Games_Lost | INT | Games with a loss outcome |
| Games_Quit | INT | Games where the player quit |
| Games_Restart | INT | Games restarted |
| Loaded_Games | INT | Games that reached the loaded state |
| Unknown_EndStatus_GameCount | INT | Games with an unknown end status |

### Game_Mode Values

| Value | Description |
|-------|-------------|
| `lod` | Lawn of Doom |
| `quest` | Quest mode |
| `pennys` | Penny's Pursuit (rift) |
| `vasebreaker_gametime` | Vasebreaker |
| `dangerroom_gametime` | Danger Room |
| `arena` | Arena / Joust |
| `lte_gametime` | Limited-time events |
| `tutorial` | Tutorial levels |
| `POTW` | Plant of the Week |
| `Plant_Nursery` | Plant Nursery |
| `adventure` | Adventure mode |
| `others` | All other / unclassified |
| `unknown_event {potw/plantnursery}` | Unclassified POTW or Plant Nursery event |

## Source Tables

- **NEW_LEVEL** — Raw level start/end events

## Key Relationships

- **PlayerID** links to all other player-level tables

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Game mode is derived from `LevelName` patterns using `ILIKE` matching.
- Table is rebuilt with a **14-day lookback** window.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLAYERID | 10,000 | 9,943 | (9,943 unique) |
| GAME_MODE | 10,000 | 13 | `POTW`, `Plant_Nursery`, `adventure`, `arena`, `dangerroom_gametime`, `lod`, `lte_gametime`, `others`, `pennys`, `quest` ... (13 total) |
| GAMES_PLAYED | 10,000 | 34 | (34 unique) |
| GAMES_WON | 10,000 | 10 | `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9` |
| GAMES_LOST | 10,000 | 22 | `0`, `1`, `10`, `11`, `12`, `13`, `15`, `18`, `19`, `2` ... (22 total) |
| GAMES_QUIT | 10,000 | 15 | `0`, `1`, `10`, `13`, `2`, `20`, `21`, `24`, `3`, `4` ... (15 total) |
| GAMES_RESTART | 10,000 | 23 | `0`, `1`, `10`, `105`, `11`, `13`, `14`, `18`, `2`, `20` ... (23 total) |
| LOADED_GAMES | 10,000 | 39 | (39 unique) |
| UNKNOWN_ENDSTATUS_GAMECOUNT | 10,000 | 1 | `0` |
