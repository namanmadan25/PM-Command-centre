# Common SQL Patterns

Reusable query templates for PvZ2 analytics on Snowflake. All queries target the `SLINGSHOT.PVZ2` schema.

## DAU (Daily Active Users)

```sql
-- DAU by platform
SELECT Date, Platform, COUNT(DISTINCT PvZPopCapID) AS DAU
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW
WHERE Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2
ORDER BY 1;
```

## DAU Excluding Cheaters

```sql
SELECT f.Date, f.Platform, COUNT(DISTINCT f.PvZPopCapID) AS DAU
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
LEFT JOIN SLINGSHOT.PVZ2.PVZ2_CHEATERS c
  ON f.PvZPopCapID = c.PlayerID AND f.Date = c.Date
WHERE f.Date BETWEEN '2025-01-01' AND '2025-01-31'
  AND c.PlayerID IS NULL
GROUP BY 1, 2
ORDER BY 1;
```

## Daily Revenue

```sql
-- Daily revenue from validated transactions
SELECT Date, Platform,
       SUM(Sales_USD) AS Daily_Revenue,
       COUNT(DISTINCT CASE WHEN Sales_USD > 0 THEN PvZPopCapID END) AS Paying_Users
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW
WHERE Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2
ORDER BY 1;
```

## Revenue by SKU

```sql
-- Revenue breakdown by SKU (validated only)
SELECT Date, SKU, ProductName, MarketScheduleName,
       COUNT(DISTINCT TransactionID) AS Transactions,
       SUM(DOLLARAMOUNT) AS Revenue_USD
FROM SLINGSHOT.PVZ2.SKUPURCHASE_VALID
WHERE ValidTransaction = TRUE
  AND Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2, 3, 4
ORDER BY Revenue_USD DESC;
```

## Retention (Dx)

```sql
-- D1, D7, D30 retention
WITH installs AS (
    SELECT PvZPopCapID, Install_Date
    FROM SLINGSHOT.PVZ2.FACT_PLAYER_DM_VW
    WHERE Install_Date BETWEEN '2025-01-01' AND '2025-01-31'
),
activity AS (
    SELECT DISTINCT PvZPopCapID, Date
    FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW
)
SELECT i.Install_Date,
       COUNT(DISTINCT i.PvZPopCapID) AS Installs,
       COUNT(DISTINCT CASE WHEN a1.PvZPopCapID IS NOT NULL THEN i.PvZPopCapID END) AS D1_Retained,
       COUNT(DISTINCT CASE WHEN a7.PvZPopCapID IS NOT NULL THEN i.PvZPopCapID END) AS D7_Retained,
       COUNT(DISTINCT CASE WHEN a30.PvZPopCapID IS NOT NULL THEN i.PvZPopCapID END) AS D30_Retained
FROM installs i
LEFT JOIN activity a1 ON i.PvZPopCapID = a1.PvZPopCapID AND a1.Date = i.Install_Date + 1
LEFT JOIN activity a7 ON i.PvZPopCapID = a7.PvZPopCapID AND a7.Date = i.Install_Date + 7
LEFT JOIN activity a30 ON i.PvZPopCapID = a30.PvZPopCapID AND a30.Date = i.Install_Date + 30
GROUP BY 1
ORDER BY 1;
```

## Session Length Analysis

```sql
-- Average session length and count per player segment
SELECT f.Date, f.Committed,
       AVG(a.AppTimeMinutes) AS Avg_AppTime_Min,
       AVG(a.TotalSessions) AS Avg_Sessions,
       AVG(a.AppTimeMinutes / NULLIF(a.TotalSessions, 0)) AS Avg_Session_Length_Min
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
JOIN SLINGSHOT.PVZ2.FACT_APPTIME a
  ON f.PvZPopCapID = a.PlayerID AND f.Date = a.Date
WHERE f.Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2
ORDER BY 1;
```

## Games Played by Game Mode

```sql
-- Games played by mode
SELECT Date, Game_Mode,
       SUM(Games_Played) AS Total_Games,
       SUM(Games_Won) AS Total_Wins,
       ROUND(SUM(Games_Won) * 100.0 / NULLIF(SUM(Games_Played), 0), 1) AS Win_Rate_Pct
FROM SLINGSHOT.PVZ2.FACT_GAMESPLAYED_DAILY
WHERE Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2
ORDER BY 1, Total_Games DESC;
```

## Currency Balance Distribution

```sql
-- Gem balance distribution by committed status
SELECT f.Committed, cb.CurrencyID,
       ROUND(AVG(cb.CurrentBalance), 0) AS Avg_Balance,
       PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cb.CurrentBalance) AS Median_Balance,
       PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY cb.CurrentBalance) AS P95_Balance
FROM SLINGSHOT.PVZ2.FACT_CURRENCYBALANCE_DAILY cb
JOIN SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
  ON cb.PlayerID = f.PvZPopCapID AND cb.Date = f.Date
WHERE cb.Date = '2025-01-15'
  AND cb.CurrencyID = 'gems'
GROUP BY 1, 2;
```

## Currency Economy (Inflow/Outflow by Reason)

```sql
-- Daily gem economy: where gems come from and where they go
SELECT Date, Reason,
       SUM(CASE WHEN Delta > 0 THEN Delta ELSE 0 END) AS Inflow,
       SUM(CASE WHEN Delta < 0 THEN Delta ELSE 0 END) AS Outflow
FROM SLINGSHOT.PVZ2.NEW_CURRENCYADJ
WHERE Date BETWEEN '2025-01-01' AND '2025-01-07'
  AND CurrencyID = 'gems'
  AND Reason != 'ServerDelta'
GROUP BY 1, 2
ORDER BY 1, Inflow DESC;
```

## Level Win Rate

```sql
-- Win rate by level (adventure mode)
SELECT LevelName,
       COUNT(DISTINCT CASE WHEN Action = 'started' THEN LevelGUID END) AS Starts,
       COUNT(DISTINCT CASE WHEN Action = 'won' THEN LevelGUID END) AS Wins,
       COUNT(DISTINCT CASE WHEN Action = 'lost' THEN LevelGUID END) AS Losses,
       ROUND(Wins * 100.0 / NULLIF(Starts, 0), 1) AS Win_Rate_Pct
FROM SLINGSHOT.PVZ2.NEW_LEVEL
WHERE Date BETWEEN '2025-01-01' AND '2025-01-31'
  AND StartOrigin = 'adventure'
GROUP BY 1
HAVING Starts >= 100
ORDER BY Win_Rate_Pct ASC;
```

## Plant Popularity in Levels

```sql
-- Most used plants
SELECT lt.PlantName,
       COUNT(DISTINCT lt.LevelGUID) AS Levels_Used_In,
       AVG(lt.PlantLevel) AS Avg_Level,
       SUM(CASE WHEN lt.Boosted THEN 1 ELSE 0 END) * 100.0 / COUNT(*) AS Boost_Rate_Pct
FROM SLINGSHOT.PVZ2.NEW_LEVELTEAM lt
WHERE lt.Date BETWEEN '2025-01-01' AND '2025-01-31'
  AND lt.Forced = FALSE
GROUP BY 1
ORDER BY Levels_Used_In DESC
LIMIT 20;
```

## A/B Test Analysis

```sql
-- A/B test variant performance
SELECT t.TestName, t.Variant,
       COUNT(DISTINCT t.PlayerID) AS Users,
       AVG(f.Sales_USD) AS Avg_Daily_Revenue,
       AVG(a.AppTimeMinutes) AS Avg_AppTime
FROM SLINGSHOT.PVZ2.NEW_ABTESTING t
JOIN SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
  ON t.PlayerID = f.PvZPopCapID AND t.Date = f.Date
LEFT JOIN SLINGSHOT.PVZ2.FACT_APPTIME a
  ON t.PlayerID = a.PlayerID AND t.Date = a.Date
WHERE t.Date BETWEEN '2025-01-01' AND '2025-01-31'
  AND t.Status = 'Applied'
  AND t.TestName = 'your_test_name_here'
GROUP BY 1, 2;
```

## Player Lookup (Single Player Deep Dive)

```sql
-- Full player profile
WITH player AS (SELECT '<<PLAYER_ID>>' AS pid)
SELECT
    dm.PvZPopCapID,
    dm.Install_Date,
    dm.Last_Access_Date,
    DATEDIFF('day', dm.Install_Date, CURRENT_DATE()) AS Lifetime_Days,
    latest.Committed,
    latest.Lifetime_Sales_USD,
    latest.Lifetime_Transactions,
    latest.Platform,
    latest.Country
FROM player p
JOIN SLINGSHOT.PVZ2.FACT_PLAYER_DM_VW dm ON p.pid = dm.PvZPopCapID
LEFT JOIN (
    SELECT * FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW
    WHERE Date = (SELECT MAX(Date) FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW WHERE PvZPopCapID = '<<PLAYER_ID>>')
      AND PvZPopCapID = '<<PLAYER_ID>>'
) latest ON dm.PvZPopCapID = latest.PvZPopCapID;
```

## Ad Revenue Funnel

```sql
-- Ad play completion rate by location
SELECT LocationID, AdType,
       COUNT(CASE WHEN Result = 'Shown' THEN 1 END) AS Shown,
       COUNT(CASE WHEN Result = 'Completed' THEN 1 END) AS Completed,
       COUNT(CASE WHEN Result = 'Clicked' THEN 1 END) AS Clicked,
       COUNT(CASE WHEN Result = 'Cancelled' THEN 1 END) AS Cancelled,
       ROUND(Completed * 100.0 / NULLIF(Shown, 0), 1) AS Completion_Rate
FROM SLINGSHOT.PVZ2.NEW_ADPLAY
WHERE Date BETWEEN '2025-01-01' AND '2025-01-31'
GROUP BY 1, 2
ORDER BY Shown DESC;
```

## Tips

1. **Always filter on `Date`, not `partition_date`** — `Date` is the actual event date; `partition_date` is the ingestion date and may differ for late-arriving data
2. **Use FACT tables** when they cover your need — they're pre-aggregated and cheaper to query
3. **Exclude cheaters** by LEFT JOIN to `PVZ2_CHEATERS` and filtering `WHERE c.PlayerID IS NULL`
4. **For revenue**, use `SKUPURCHASE_VALID WHERE ValidTransaction = TRUE` or `ECOMM WHERE validtransaction = TRUE`
5. **PlayerID aliases**: remember `PvZPopCapID` in Session/EnteredGame/FACT tables vs `PlayerID` in most others
6. **Offline data**: events can arrive up to 14 days late — use `Date` (adjusted) not `partition_date` for analysis dates
