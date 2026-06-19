# PvZ2 Analytics Data Dictionary

## Overview

This documentation serves as the **data dictionary** for Plants vs Zombies 2 analytics data stored in **Snowflake** (`SLINGSHOT.PVZ2` schema). It is designed to be referenced by AI assistants and analysts when writing SQL queries.

## Data Flow Architecture

```
┌──────────────┐     ┌───────────────────┐     ┌──────────────────────────────┐     ┌─────────────────────────┐
│  PvZ2 Client │────▶│  Starlight SDK    │────▶│  SLINGSHOT.PVZ2.             │────▶│  NEW_* Telemetry Tables │
│  (iOS/Android)│     │  (Event Ingestion)│     │  EVENTS_ORC_RAW (JSON)      │     │  (event-specific)       │
└──────────────┘     └───────────────────┘     └──────────────────────────────┘     └────────────┬────────────┘
                                                                                                │
                                                                                    ┌───────────▼───────────┐
                                                                                    │  FACT_* Tables         │
                                                                                    │  (aggregated/derived) │
                                                                                    └───────────────────────┘
```

1. **Client** sends analytics events via the Starlight SDK to Snowflake
2. All events land in a single raw table: `SLINGSHOT.PVZ2.EVENTS_ORC_RAW` (JSON format, view over `EVENTS_ORC_EXTRACT`)
3. **Airflow ETLs** (GitLab: `https://gitlab.ea.com/slingshot/etls/pvz2_sf_etls.git`) parse the JSON and insert into `NEW_*` tables
4. **FACT tables** are built on top of `NEW_*` tables for common aggregated queries (DAU, revenue, currency balances, games played)

## Important: Old vs New Telemetry

| | Old Telemetry | New Telemetry |
|---|---|---|
| **Data period** | Before 2024-10-01 | From 2024-10-01 onward |
| **Table prefix** | Various names (e.g. `SESSIONSTART`, `GAMECURRENCY`, `GAMEPLAY`) | `NEW_*` prefix (e.g. `NEW_SESSION`, `NEW_CURRENCYADJ`, `NEW_LEVEL`) |
| **Use for analysis** | Legacy/historical only | **All current analysis uses these** |

> **Always use `NEW_*` tables for current analysis. Use FACT tables where possible as they consume fewer resources.**

## Snowflake Location

- **Database.Schema**: `SLINGSHOT.PVZ2`
- **Raw Table**: `SLINGSHOT.PVZ2.EVENTS_ORC_RAW` (VIEW)
- **Owner**: `POPCAP_FULL`

## Key Identifiers (UUIDs)

| ID | Description | Scope |
|---|---|---|
| **PlayerID** | Persist Server ID (PCP ID). Unique per player. Also called `PvZPopCapID` in some tables. | Global |
| **SessionID** | Generated at session start. Changes if PlayerID changes via conflict resolution. | Per session |
| **DeviceID** | Unique per device. | Per device |
| **LevelGUID** | Generated at the start of a combat/level. Used for all level-related analytics. | Per level play |
| **TransactionID** | Tracks a purchase, currency change, or progression. Links SKU purchases to currency payouts. | Per transaction |
| **ZenGardenSessionID** | Created when player opens Zen Garden, discarded on exit. | Per Zen Garden visit |
| **SynergyID** | EA Synergy platform ID for the player. Present in most newer events. | Global |
| **PersonaID** | EA Persona ID for the player. Present in some newer events. | Global |

## Table Categories

### New Telemetry Tables (PRIMARY — use these)

| Snowflake Table | Description | Doc |
|---|---|---|
| `NEW_SESSION` | Session start/pause/resume tracking | [tables/Session.md](tables/Session.md) |
| `NEW_DEVICEINFO` | Player device info | [tables/DeviceInfo.md](tables/DeviceInfo.md) |
| `NEW_PLAYERINFO` | Player-level info (install dates, country) | [tables/PlayerInfo.md](tables/PlayerInfo.md) |
| `NEW_ENTEREDGAME` | Player enters gameplay from home screen | [tables/EnteredGame.md](tables/EnteredGame.md) |
| `NEW_LEVEL` | Level load/start/win/lose/resign | [tables/Level.md](tables/Level.md) |
| `NEW_LEVELTEAM` | Plants used per level | [tables/LevelTeam.md](tables/LevelTeam.md) |
| `NEW_LEVELSTATS` | Detailed level play statistics | [tables/LevelStats.md](tables/LevelStats.md) |
| `NEW_SKUPURCHASE` | Store purchase attempts/results | [tables/SKUPurchase.md](tables/SKUPurchase.md) |
| `NEW_CURRENCYADJ` | Currency additions/subtractions | [tables/CurrencyAdj.md](tables/CurrencyAdj.md) |
| `NEW_UIACTION` | UI open/close/button/tab tracking | [tables/UIAction.md](tables/UIAction.md) |
| `NEW_ABTESTING` | A/B test variant tracking | [tables/ABTesting.md](tables/ABTesting.md) |
| `NEW_ACCOUNTREGISTRATIONSTATUS` | Account linking/reconciliation | [tables/AccountRegistrationStatus.md](tables/AccountRegistrationStatus.md) |
| `NEW_ADPLAY` | Ad play tracking | [tables/AdPlay.md](tables/AdPlay.md) |
| `NEW_AGEGATE` | Age gate display/completion | [tables/AgeGate.md](tables/AgeGate.md) |
| `NEW_CALENDAR` | Calendar reward status | [tables/Calendar.md](tables/Calendar.md) |
| `NEW_FTUESTATUS` | First-time user experience funnel | [tables/FTUEStatus.md](tables/FTUEStatus.md) |
| `NEW_JOUSTMATCH` | Joust/Arena match tracking | [tables/JoustMatch.md](tables/JoustMatch.md) |
| `NEW_LODSTATUS` | Level of the Day tracking | [tables/LODStatus.md](tables/LODStatus.md) |
| `NEW_LTESTATUS` | Limited Time Event progression | [tables/LTEStatus.md](tables/LTEStatus.md) |
| `NEW_MEMORYINFO2` | Android memory diagnostics | [tables/MemoryInfo2.md](tables/MemoryInfo2.md) |
| `NEW_MESSAGING` | Push/local notification & ad messaging | [tables/Messaging.md](tables/Messaging.md) |
| `NEW_OFFERFUNNEL` | Store offer effectiveness | [tables/OfferFunnel.md](tables/OfferFunnel.md) |
| `NEW_PLANTOWNERSHIP` | Startup plant inventory snapshot | [tables/PlantOwnership.md](tables/PlantOwnership.md) |
| `NEW_PLANTPROGRESSION` | Plant unlock/level/mastery/costume | [tables/PlantProgression.md](tables/PlantProgression.md) |
| `NEW_POWERUPUSED` | Power-up usage in levels | [tables/PowerUpUsed.md](tables/PowerUpUsed.md) |
| `NEW_QUESTSTATUS` | Quest progression | [tables/QuestStatus.md](tables/QuestStatus.md) |
| `NEW_RAPSTATUS` | Rent-A-Plant selections | [tables/RAPStatus.md](tables/RAPStatus.md) |
| `NEW_RIFTSTATUS` | Rift mode progression | [tables/RiftStatus.md](tables/RiftStatus.md) |
| `NEW_ZENGARDEN` | Zen Garden actions | [tables/ZenGarden.md](tables/ZenGarden.md) |

### FACT Tables (PREFERRED for common queries — less resource-intensive)

| Snowflake Table | Description | Doc |
|---|---|---|
| `FACT_COMMITTED_PLAYER_DLY_VW` | Daily player-level: sales_USD, lifetime_sales, committed status, sessions | [tables/FACT_COMMITTED_PLAYER_DLY.md](tables/FACT_COMMITTED_PLAYER_DLY.md) |
| `FACT_CURRENCYBALANCE_DAILY` | Daily currency snapshot per player (gems, coins, mints, sprouts, tickets) | [tables/FACT_CURRENCYBALANCE_DAILY.md](tables/FACT_CURRENCYBALANCE_DAILY.md) |
| `FACT_PLAYER_DM_VW` | Player dimension: install date, last access date | [tables/FACT_PLAYER_DM.md](tables/FACT_PLAYER_DM.md) |
| `FACT_GAMESPLAYED_DAILY` | Daily games played by game mode per player | [tables/FACT_GAMESPLAYED_DAILY.md](tables/FACT_GAMESPLAYED_DAILY.md) |
| `FACT_APPTIME` | Daily app time (minutes) and session count per player | [tables/FACT_APPTIME.md](tables/FACT_APPTIME.md) |
| `SKUPURCHASE_VALID` | Validated MTX purchases (jailbroken/fraud filtered) | [tables/SKUPURCHASE_VALID.md](tables/SKUPURCHASE_VALID.md) |
| `ECOMM` | SKU-level purchase data with `validtransaction` flag | [tables/ECOMM.md](tables/ECOMM.md) |
| `PVZ2_CHEATERS` | Daily cheater flags per player | [tables/PVZ2_CHEATERS.md](tables/PVZ2_CHEATERS.md) |

### Mapping/Dimension Tables

| Snowflake Table | Description |
|---|---|
| `DIM_COUNTRIES` | Country code → country name lookup |
| `PRODUCTS_IMPORT` | Product catalog (SKU, price, product name) |
| `MARKETSCHEDULE_IMPORT` | Market schedule definitions |
| `PLANT_RARITY_GROUP` | Plant ID → rarity group mapping |
| `CALENDAR_ID_MAP` | Calendar ID mapping |
| `COSTUME_ID_MAPPING` | Costume ID mapping |
| `NIMBLE_MTX_IMPORT` | Nimble MTX transaction validation data |
| `THYMEDEVENTS_IMPORT` | LTE/Thymed events schedule |
| `CHEATER_RULE_CODE_MAPPING` | Cheater detection rule codes |
| `CHEATER_THRESHOLD_VALUE` | Cheater detection thresholds |
| `LEVEL_NUMBER_OVERALL` | Level number ordering |
| `LOOKUP_RIFT_WORLD_LEVELS` | Rift world/level mapping |

## Supporting Files

| Doc | Content |
|---|---|
| [01_raw_events_table.md](01_raw_events_table.md) | Raw table structure and JSON parsing |
| [03_common_elements.md](03_common_elements.md) | Common columns in all tables (Date, Time, OSName, etc.) |
| [05_relationships.md](05_relationships.md) | Join paths and foreign key mappings |
| [06_currency_and_enums.md](06_currency_and_enums.md) | Currency IDs, CurrencyAdj reasons, SKUPurchase actions |
| [07_sql_patterns.md](07_sql_patterns.md) | Reusable SQL query templates |
