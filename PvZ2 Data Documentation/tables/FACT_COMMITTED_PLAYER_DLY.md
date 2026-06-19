# FACT_COMMITTED_PLAYER_DLY

## Snowflake Table

`SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_NEW`

- **Access via VIEW:** `SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW`
- **Table type:** FACT (aggregated/derived)
- **Grain:** One row per player per day they were active

## Description

Daily player-level fact table. Core table for DAU, revenue, and committed player analysis. One row per player per day they were active.

## Columns

| Column | Type | Description |
|--------|------|-------------|
| Date | DATE | Activity date |
| PARTITION_DATE | DATE | Partition date |
| Platform | STRING | `"ios"` or `"android"` |
| PvZPopCapID | STRING | Player identifier (PlayerID) |
| Days | INT | Days since install |
| Install_Date | DATE | Player install date |
| Country | STRING | Country (from DIM_COUNTRIES) |
| Sales_USD | FLOAT | Daily sales in USD |
| Transactions | INT | Daily transaction count |
| LIFETIME_SALES_USD | FLOAT | Cumulative lifetime sales in USD |
| LIFETIME_TRANSACTIONS | INT | Cumulative lifetime transaction count |
| Commit_7 | INT | 1 if the player played 7 consecutive days |
| Commit_28 | INT | 1 if the player played in the 28-day window |
| Committed | STRING | `"Committed"`, `"UnCommitted"`, or `"New"` |
| Last_Committed_Status | STRING | Previous committed status |
| SynergyID | STRING | Synergy identifier |
| Sessions | INT | Daily session count |
| Lifetime_Spender | STRING | `"Lifetime-Spender"` or `"Non-Spender"` |
| LTV_Spend_Cohort | STRING | Lifetime spend range bucket — see values below |
| LTV_Spend_Cohort_Buckets | STRING | Simplified spend tier — see values below |
| Age_Bucket | STRING | Player age bucket — see values below |

## Committed Logic

| Condition | Status |
|-----------|--------|
| `Days >= 28` AND (`Commit_7 = 1` OR `Commit_28 = 1`) | `"Committed"` |
| `Days >= 28` AND `Commit_7 = 0` AND `Commit_28 = 0` | `"UnCommitted"` |
| `Days < 28` | `"New"` |

## LTV_Spend_Cohort Values

| Value | Description |
|-------|-------------|
| `Non-Spend` | No lifetime spend |
| `0-10` | $0–$10 lifetime |
| `10-50` | $10–$50 lifetime |
| `50-100` | $50–$100 lifetime |
| `100-250` | $100–$250 lifetime |
| `250-500` | $250–$500 lifetime |
| `500-1000` | $500–$1,000 lifetime |
| `>1000` | Over $1,000 lifetime |

## LTV_Spend_Cohort_Buckets Values

| Value | Description |
|-------|-------------|
| `Non-Spend` | Never spent |
| `Fish` | Low spender |
| `Dolphin` | Medium spender |
| `Whale` | High spender |

## Age_Bucket Values

| Value | Description |
|-------|-------------|
| `0-7 Days` | First week |
| `8-30 Days` | First month |
| `31-90 Days` | 1–3 months |
| `91-180 Days` | 3–6 months |
| `181-365 Days` | 6–12 months |
| `>1 and <=8 Years` | 1–8 years |
| `>8 Years+` | Over 8 years |

## Source Tables

- **NEW_SESSION** — DAU base (active players per day)
- **DIM_COUNTRIES** — Country mapping
- **FACT_PLAYER_DM_VW** — Install dates
- **ECOMM** — Revenue (validated transactions only)

## Key Relationships

- **PvZPopCapID** links to all other player-level tables
- Feeds into **FACT_PLAYER_DM_NEW**, **FACT_CURRENCYBALANCE_DAILY**

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- Always use the view `FACT_COMMITTED_PLAYER_DLY_VW` for queries.
- The PlayerID column in this table is named **PvZPopCapID**.
- Revenue data comes from **ECOMM** (validated transactions only).

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| PLATFORM | 10,000 | 2 | `android`, `ios` |
| PVZPOPCAPID | 10,000 | 10,000 | (10,000 unique) |
| DAYS | 10,000 | 2,157 | (2,157 unique) |
| INSTALL_DATE | 10,000 | 2,157 | (2,157 unique) |
| COUNTRY | 9,638 | 139 | (139 unique) |
| SALES_USD | 10,000 | 14 | `0.0`, `0.99`, `104.950002`, `14.98`, `17.97`, `19.96`, `19.97`, `19.99`, `2.99`, `26.94` ... (14 total) |
| TRANSACTIONS | 10,000 | 7 | `0`, `1`, `2`, `3`, `4`, `5`, `6` |
| LIFETIME_SALES_USD | 10,000 | 444 | (444 unique) |
| LIFETIME_TRANSACTIONS | 10,000 | 78 | (78 unique) |
| COMMIT_7 | 10,000 | 2 | `0`, `1` |
| COMMIT_28 | 10,000 | 2 | `0`, `1` |
| COMMITTED | 10,000 | 3 | `Committed`, `New`, `UnCommitted` |
| LAST_COMMITTED_STATUS | 0 | 0 | (0 unique) |
| SYNERGYID | 0 | 0 | (0 unique) |
| SESSIONS | 10,000 | 30 | (30 unique) |
| LIFETIME_SPENDER | 10,000 | 2 | `Lifetime-Spender`, `Non-Spender` |
| LTV_SPEND_COHORT | 10,000 | 8 | `0-10`, `10-50`, `100-250`, `250-500`, `50-100`, `500-1000`, `>1000`, `Non-Spend` |
| LTV_SPEND_COHORT_BUCKETS | 10,000 | 4 | `Dolphin`, `Fish`, `Non-Spend`, `Whale` |
| AGE_BUCKET | 10,000 | 7 | `0-7 Days`, `181-365 Days`, `31-90 Days`, `8-30 Days`, `91-180 Days`, `>1 and <=8 Years`, `>8 Years+` |
