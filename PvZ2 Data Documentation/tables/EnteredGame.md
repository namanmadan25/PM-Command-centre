# EnteredGame

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_ENTEREDGAME`

- **Raw event filter:** `st1 = 'EnteredGame'`
- **Approximate row count:** ~2.3 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PvZPopCapID | STRING | Player identifier (this is PlayerID, aliased) |
| HighestWorldLevelPlayed | STRING | Highest world-level combination reached |
| HighestWorldPlayed | STRING | Highest world reached |
| ProfileCount | INT | Number of profiles on device |
| ATTAccepted | BOOLEAN | App Tracking Transparency accepted |
| ArenaUnlocked | BOOLEAN | Arena feature unlocked |
| CalendarUnlocked | BOOLEAN | Calendar feature unlocked |
| EA2Eligible | BOOLEAN | EA2 eligibility flag |
| EAAdsAccepted | BOOLEAN | EA ads consent accepted |
| JoustEligible | BOOLEAN | Joust mode eligible |
| LTEUnlocked | BOOLEAN | Limited Time Event unlocked |
| RentAPlantOffers | BOOLEAN | Rent-a-Plant offers available |
| RiftUnlocked | BOOLEAN | Rift feature unlocked |
| ThirdPartyAdsAccepts | BOOLEAN | Third-party ads consent accepted |
| VaseBreakerUnlocked | BOOLEAN | Vase Breaker mode unlocked |
| ZenGardenUnlocked | BOOLEAN | Zen Garden feature unlocked |
| SynergyID | VARCHAR | Cross-platform Synergy identifier |
| PersonaID | VARCHAR | EA Persona identifier |
| AdsFreeToken | BOOLEAN | Ads-free token active |

## HighestWorldPlayed Values

| Value | World |
|-------|-------|
| `tutorial` | Tutorial |
| `egypt` | Ancient Egypt |
| `pirate` | Pirate Seas |
| `cowboy` | Wild West |
| `future` | Far Future |
| `dark` | Dark Ages |
| `beach` | Big Wave Beach |
| `iceage` | Frostbite Caves |
| `lostcity` | Lost City |
| `eighties` | Neon Mixtape Tour |
| `kungfu` | Jurassic Marsh |
| `modern` | Modern Day |
| `dino` | Dinosaur era |
| `carnival` | Carnival |
| `chinesegarden` | Chinese Garden |
| `skycity` | Sky City |
| `mausoleum` | Mausoleum |
| `rainbowmarket` | Rainbow Market |
| `tower` | Tower |
| `aprilfools` | April Fools |

## Key Relationships

- **SessionID** links to Session, Level, SKUPurchase, CurrencyAdj, UIAction
- **PvZPopCapID** is the player key (same as PlayerID elsewhere)

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The PlayerID column is named **PvZPopCapID** in this table.
- Filter `LENGTH(PvZPopCapID) > 30` to remove junk/invalid player IDs.
- Sent when the player **leaves the Home Screen to play** a level.
- **NOT** sent for navigating to adventure log, news, or settings screens.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 9,953 | (9,953 unique) |
| PVZPOPCAPID | 10,000 | 9,785 | (9,785 unique) |
| HIGHESTWORLDLEVELPLAYED | 10,000 | 36 | (36 unique) |
| HIGHESTWORLDPLAYED | 9,603 | 20 | `aprilfools`, `beach`, `carnival`, `chinesegarden`, `cowboy`, `dark`, `dino`, `egypt`, `eighties`, `future` ... (20 total) |
| PROFILECOUNT | 10,000 | 18 | `0`, `1`, `10`, `11`, `13`, `14`, `16`, `19`, `2`, `21` ... (18 total) |
| ATTACCEPTED | 10,000 | 2 | `False`, `True` |
| ARENAUNLOCKED | 10,000 | 2 | `False`, `True` |
| CALENDARUNLOCKED | 10,000 | 2 | `False`, `True` |
| EA2ELIGIBLE | 10,000 | 1 | `True` |
| EAADSACCEPTED | 10,000 | 2 | `False`, `True` |
| JOUSTELIGIBLE | 10,000 | 2 | `False`, `True` |
| LTEUNLOCKED | 10,000 | 2 | `False`, `True` |
| RENTAPLANTOFFERS | 10,000 | 2 | `False`, `True` |
| RIFTUNLOCKED | 10,000 | 2 | `False`, `True` |
| THIRDPARTYADSACCEPTS | 10,000 | 2 | `False`, `True` |
| VASEBREAKERUNLOCKED | 10,000 | 2 | `False`, `True` |
| ZENGARDENUNLOCKED | 10,000 | 2 | `False`, `True` |
| SYNERGYID | 9,902 | 9,695 | (9,695 unique) |
| PERSONAID | 8,774 | 8,582 | (8,582 unique) |
| ADSFREETOKEN | 9,972 | 2 | `0.0`, `1.0` |
