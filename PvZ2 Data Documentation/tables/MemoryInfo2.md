# MemoryInfo2

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_MEMORYINFO2`

- **Raw event filter:** `st1 = 'MemoryInfo2'`
- **Approximate row count:** ~41.8 billion
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| DeviceID | STRING | Device identifier |
| OneMinUsedAvg | BIGINT | Average memory used over last 1 minute (bytes) |
| FiveMinUsedAvg | BIGINT | Average memory used over last 5 minutes (bytes) |
| OneMinUsedMax | BIGINT | Maximum memory used over last 1 minute (bytes) |
| FiveMinUsedMax | BIGINT | Maximum memory used over last 5 minutes (bytes) |
| OneMinLowMemory | BOOLEAN | Whether low-memory warning fired in last 1 minute |
| FiveMinLowMemory | BOOLEAN | Whether low-memory warning fired in last 5 minutes |
| Threshold | BIGINT | Low-memory warning threshold (bytes) |
| TotalMem | BIGINT | Total device memory (bytes) |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **DeviceID** links to DeviceInfo

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- **Android only** — this event is not sent on iOS.
- All memory values are in **bytes** and stored as **BIGINT** (not INT).
- Uses `coalesce(ActionTime, ts)` for the Date column derivation.
