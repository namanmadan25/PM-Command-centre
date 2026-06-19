# Currency & Enum Reference

## Tracked Currency IDs (NEW_CURRENCYADJ)

| CurrencyID | Description | AdjustParam2 |
|---|---|---|
| `coins` | In-game coins | |
| `gems` | Premium currency | |
| `tickets` | Arena tickets | |
| `mints` | Mints currency | |
| `sprouts` | Sprouts | |
| `pennyfuel` | Penny's Pursuit fuel | |
| `pennytech` | Penny tech currency | |
| `zombosssignal` | Zomboss signal | |
| `seasoncrowns` | Season crowns currency | |
| `energy_blue` | Blue energy (event currency) | |
| `energy_green` | Green energy (event currency) | |
| `energy_pink` | Pink energy (event currency) | |
| `ltecurrency_zombosseum` | Zombosseum LTE currency | |
| `powerup` | Power-ups | powerup type |
| `PlantXP` | Plant XP (shards) | plant type name |
| `PlantLevel` | Plant level | plant type name |
| `PlantMasterLevel` | Plant mastery level | plant type name |

## FACT_CURRENCYBALANCE_DAILY Currencies

Only 5 currencies tracked in the daily balance table:
`coins`, `gems`, `mints`, `sprouts`, `tickets`

## CurrencyAdj Reasons (Placements)

### Store/Purchase
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `StorePurchase` | Store purchase deduction/addition | | |
| `SecondaryAuthenticatorLinked` | Google/Game Center auth | | |
| `Authenticated` | Email registered | Award Category | |

### Quest/Calendar/LOD
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `QuestReward` | Quest claim/claim all | Metrics Tag | Quest Unique ID |
| `CalendarClaim` | Calendar claim button | | |
| `CalendarClaimSequence` | Auto-initiated calendar claim | | |
| `CalendarRetainStreak` | Gems to retain streak | | Calendar ID |
| `LoginAndCollectOutstandingRewards` | Day rollover while using app | | |
| `LODReplay` | LOD replay currency deduction | | |
| `LODReward` | LOD level reward | | |

### Plants
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `SeedChooserPlantLevelUp` | Plant upgraded in seed chooser | | Plant Type Name |
| `AlmanacPlantLevelUp` | Plant upgraded in Almanac | | Plant Type Name |
| `SeedChooserPurchaseBoost` | Boost from seed chooser | Plant Type Name | |
| `RentedSeedSlot` | Rent seed slot in Seed Chooser | | |
| `PlantFoodPurchased` | Plant food purchased | | |
| `PowerupPurchased` | Power-up purchased | | |

### Ads/Deeplinks
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `DeeplinkAppAction` | Deeplink reward | Award type | |
| `RewardedVideoReward` | Rewarded video reward | | |

### In-Game Rewards
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `PlantfoodPurchaseTutorial` | Plant food purchase tutorial | | |
| `PickupCollectableTutorial` | Zombie drop loot tutorial | CollectableTap | Collectable type |
| `CannonMinigameReward` | Cannon minigame reward | CollectableTap | Collectable type |
| `BowlingBulbProjectile` | BowlingBulb hit reward | CollectableTap | Collectable type |
| `ZombieDropAllLoot` | Zombie loot collected | CollectableTap | Collectable type |
| `ZombieDropAction` | Zombie loot collected | CollectableTap | Collectable type |
| `ZombieCarnieMonkey` | CarnieMonkey coins | CollectableTap | Collectable type |
| `ZombieTreasureYeti` | TreasureYeti died | CollectableTap | Collectable type |
| `PlantMarigold` | Marigold coins | CollectableTap | Collectable type |
| `MoneyBag` | Level-end money bag | CollectableTap | Collectable type |
| `LevelEndReward` | Standard level-end reward | | |

### Danger Room
| Reason | Description |
|---|---|
| `DangerRoomRewards` | Danger room reward |
| `DangerRoomPurchaseExtraCard` | Extra card purchase |

### Zen Garden
| Reason | Description |
|---|---|
| `ZenGardenSpeedupGrow` | Speed up plant growth |
| `ZenGradenBuySlot` | Buy grow pot/slot |
| `SproutPlanted` | Sprout used to plant |
| `ZenGardenBoostTutorial` | Boost tutorial reward |
| `ZenGradenHarvestPlant` | Harvest reward |

### LTE
| Reason | Description | AdjustParam2 |
|---|---|---|
| `LTERewardCollected` | LTE progression reward | Event ID |
| `LTEEntryFee` | LTE level entry fee | Event ID |
| `InitializeEvent` | Preset energy/currency on event init | Event ID |
| `Refill` | Energy refilled over time | Event ID |
| `LTELevelEndReward` | ECS level end reward | |
| `LTEQuestCollected` | ECS quest reward | |
| `LTECurrencyLapsed` | Event completion currency lapsed | |

### Joust
| Reason | Description | AdjustParam1 | AdjustParam2 |
|---|---|---|---|
| `JoustRewardStreakRetention` | Retain streak on loss | | |
| `JoustTournamentResult` | Tournament end reward | rank | league index |
| `JoustSeasonReward` | Season crown reward | | |
| `JoustWinStreak` | Win streak reward | | Reward Multiplier |
| `JoustEntryFee` | Match entry fee | | |
| `PointOfLossSpendGems` | Gems for point of loss | | Purchase Count |

### Rift
| Reason | Description |
|---|---|
| `RiftPerksPurchased` | Perks purchased |
| `RiftEntryFee` | Rift entry fee |
| `RiftLevelEndRewardPennyTech` | Penny Tech on non-zomboss level end |
| `RiftLevelEndRewardZomboss` | Zomboss level reward |
| `RiftLevelEndZPSBackupReward` | ZPS backup reward |
| `RiftLevelEndZPSReward` | ZPS reward |
| `RiftLevelEndReward` | Non-zomboss level reward |
| `ZPSDecay` | ZPS decay over time |
| `ZombossSignalReset` | Zomboss signal reset |
| `RiftEventRollOverFullReset` | Rift event rollover reset |

### Misc
| Reason | Description |
|---|---|
| `cheats` | Cheat currency changes |
| `ServerDelta` | Server sync delta (already recorded by other devices) |
| `poweruppurchase` | Power-up purchase in level |

## SKUPurchase Action Values

| Action | Description |
|---|---|
| `Inspected` | Product info popup shown |
| `PurchaseStarted` | Purchase initiated (MTX and non-MTX) |
| `PurchaseCancelled` | Non-MTX purchase dialog closed |
| `PurchaseSuccess` | Purchase successful |
| `PurchaseFailed` | Purchase failed |
| `AdWatchComplete` | Ad watch completed for product |
| `AdWatchCancelled` | Ad watch cancelled |
| `Canceled` | MTX incomplete: CauseForIncompletion::Canceled |
| `Error` | MTX incomplete: Error |
| `Pending` | MTX incomplete: Pending |
| `ServiceUnavailable` | MTX incomplete: ServiceUnavailable |
| `UserNotAuthorized` | MTX incomplete: UserNotAuthorized |
| `InvalidSKU` | MTX incomplete: InvalidSKU |
| `Unknown` | MTX incomplete: Unknown |
| `Deferred` | MTX deferred |
| `ReceiptValidationFailed` | Receipt validation failed |
| `RestoreStarted` | Restore process started |
| `ZeroRestore` | No products restored |
| `RestoreFailed` | Restoration failed |
| `FulfillableTransactionsStarted` | Fulfill deferred/unrewarded purchases |

## Level Action Values

| Action | Description |
|---|---|
| `loaded` | Level file loaded |
| `started` | "Let's Rock" shown |
| `won` | Level won |
| `lost` | Level lost |
| `resigned` | Player quit voluntarily |
| `quit` | Player quit |
| `restart` | Player restarted |
| `unknown` | Unknown end status |

## Game Mode Classification (FACT_GAMESPLAYED_DAILY)

| Game_Mode | LevelName Pattern |
|---|---|
| `lod` | `lod%` |
| `quest` | `%quest%` |
| `pennys` | `rifts/%` |
| `vasebreaker_gametime` | `%vasebreaker%` |
| `dangerroom_gametime` | `%dangerroom%` |
| `arena` | `joust/%` |
| `lte_gametime` | `event/feature/%` |
| `tutorial` | `%tutorial%` or `intro%` |
| `POTW` | `event/plant%lte%` with startorigin `[EVENT_NAME_POTW]` |
| `Plant_Nursery` | `event/plant%lte%` with startorigin `[EVENT_NAME_TRIGGERED_LTE]` |
| `adventure` | World-based origins (egypt, lostcity, pirate, etc.) |
| `others` | Everything else |

## Messaging Status Values

| Status | MessageType | MessageCategory | Description |
|---|---|---|---|
| `clicked` | notification | LN/PN | Notification clicked |
| `received` | in_game/third_party | in_game/interstitial/EA2 | Ad data received |
| `load_failed` | in_game/third_party | in_game/interstitial/EA2 | Failed to load ad |
| `loaded` | in_game/third_party | in_game/interstitial/EA2 | Ad ready to show |
| `impression` | in_game/third_party | in_game/interstitial/EA2 | Ad shown |
| `impression_failed` | in_game/third_party | in_game/interstitial/EA2 | Failed to show ad |
| `click` | in_game/third_party | in_game/interstitial/EA2 | Ad clicked |
| `complete` | in_game/third_party | in_game/interstitial/EA2 | Ad complete |
| `conversion` | in_game/third_party | in_game/interstitial/EA2 | Direct purchase from ad |
