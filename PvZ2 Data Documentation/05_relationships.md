# Table Relationships & Join Guide

## Primary Key Relationships

```
PlayerID (PvZPopCapID)
├── NEW_SESSION.PvZPopCapID
├── NEW_PLAYERINFO.PlayerID
├── NEW_DEVICEINFO.PlayerID
├── NEW_ENTEREDGAME.PvZPopCapID
├── FACT_COMMITTED_PLAYER_DLY_VW.PvZPopCapID
├── FACT_PLAYER_DM_VW.PvZPopCapID
├── FACT_CURRENCYBALANCE_DAILY.PlayerID
└── (all other tables).PlayerID

SessionID
├── NEW_SESSION.SessionID
└── (most tables).SessionID

LevelGUID
├── NEW_LEVEL.LevelGUID
├── NEW_LEVELTEAM.LevelGUID
├── NEW_LEVELSTATS.LevelGUID
├── NEW_POWERUPUSED.LevelGUID
├── NEW_RIFTSTATUS.LevelGUID
├── NEW_JOUSTMATCH.LevelGUID
├── NEW_LODSTATUS.LevelGUID
├── NEW_RAPSTATUS.LevelGUID
└── NEW_FTUESTATUS.LevelGUID

TransactionID
├── NEW_SKUPURCHASE.TransactionID
├── NEW_CURRENCYADJ.TransactionID
├── NEW_ADPLAY.TransactionID
├── NEW_CALENDAR.TransactionID
├── NEW_PLANTPROGRESSION.TransactionID
├── NEW_ZENGARDEN.TransactionID
├── NEW_JOUSTMATCH.TransactionID
├── NEW_RIFTSTATUS.TransactionID
├── NEW_RAPSTATUS.TransactionID
├── NEW_LODSTATUS.TransactionID
├── NEW_LTESTATUS.TransactionID
├── NEW_QUESTSTATUS.TransactionID
├── NEW_POWERUPUSED.TransactionID
└── NEW_MESSAGING.TransactionID

DeviceID
├── NEW_DEVICEINFO.DeviceID
├── NEW_SESSION.DeviceID
└── NEW_MEMORYINFO2.DeviceID
```

## Common Join Patterns

### Player + Session
```sql
-- Get player info with session details
SELECT s.Date, s.PvZPopCapID, p.DeviceCountry, p.NimbleCountry, s.Action
FROM SLINGSHOT.PVZ2.NEW_SESSION s
JOIN SLINGSHOT.PVZ2.NEW_PLAYERINFO p
  ON s.PvZPopCapID = p.PlayerID
  AND s.Date = p.Date  -- same-day join for matching snapshots
WHERE s.Date = '2025-01-15';
```

### Level + LevelTeam + LevelStats (via LevelGUID)
```sql
-- Full level play details: what happened, which plants, what stats
SELECT l.*, lt.PlantName, lt.PlantLevel, ls.Score, ls.MowersUsed
FROM SLINGSHOT.PVZ2.NEW_LEVEL l
JOIN SLINGSHOT.PVZ2.NEW_LEVELTEAM lt ON l.LevelGUID = lt.LevelGUID
JOIN SLINGSHOT.PVZ2.NEW_LEVELSTATS ls ON l.LevelGUID = ls.LevelGUID
WHERE l.Date = '2025-01-15' AND l.Action = 'won';
```

### SKU Purchase → Currency Payout (via TransactionID)
```sql
-- Trace a purchase to its currency payouts
SELECT sp.SKU, sp.ProductName, sp.DOLLARAMOUNT,
       ca.CurrencyID, ca.Delta, ca.Reason
FROM SLINGSHOT.PVZ2.NEW_SKUPURCHASE sp
JOIN SLINGSHOT.PVZ2.NEW_CURRENCYADJ ca
  ON sp.TransactionID = ca.TransactionID
  AND sp.PlayerID = ca.PlayerID
WHERE sp.Action = 'PurchaseSuccess'
  AND sp.Date = '2025-01-15';
```

### FACT table with Cheater Exclusion
```sql
-- DAU excluding cheaters
SELECT f.Date, COUNT(DISTINCT f.PvZPopCapID) AS DAU
FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW f
LEFT JOIN SLINGSHOT.PVZ2.PVZ2_CHEATERS c
  ON f.PvZPopCapID = c.PlayerID AND f.Date = c.Date
WHERE f.Date >= '2025-01-01'
  AND c.PlayerID IS NULL  -- exclude cheaters
GROUP BY 1;
```

## PlayerID Column Name Variations

> **Important**: PlayerID is not always called `PlayerID`:

| Table | Column Name |
|---|---|
| NEW_SESSION | `PvZPopCapID` |
| NEW_ENTEREDGAME | `PvZPopCapID` |
| FACT_COMMITTED_PLAYER_DLY_VW | `PvZPopCapID` |
| FACT_PLAYER_DM_VW | `PvZPopCapID` |
| FACT_CURRENCYBALANCE_DAILY | `PlayerID` |
| NEW_LEVELTEAM | `PlayerID` (from UID) |
| NEW_LEVELSTATS | `PlayerID` (from UID) |
| NEW_POWERUPUSED | `PlayerID` (from UID) |
| All other NEW_* tables | `PlayerID` |

## Tables WITHOUT SessionID

These tables don't have a SessionID column:
- `NEW_LEVELTEAM` (join via LevelGUID → NEW_LEVEL)
- `NEW_LEVELSTATS` (join via LevelGUID → NEW_LEVEL)
- `NEW_POWERUPUSED` (join via LevelGUID → NEW_LEVEL)
