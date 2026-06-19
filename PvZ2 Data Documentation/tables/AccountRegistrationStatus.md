# AccountRegistrationStatus

## Snowflake Table

`SLINGSHOT.PVZ2.NEW_ACCOUNTREGISTRATIONSTATUS`

- **Raw event filter:** `st1 = 'AccountRegistrationStatus'`
- **Approximate row count:** ~46 million
- **Common columns included:** Date, Time, partition_date, OSName, ProductVersion, ClientVersionCode — see [03_common_elements.md](../03_common_elements.md)

## Columns

| Column | Type | Description |
|--------|------|-------------|
| SessionID | VARCHAR | Unique session identifier |
| PlayerID | STRING | Player identifier |
| Action | STRING | Registration funnel action — see values below |
| ReconcileSelectedPlayerID | STRING | Player ID selected during reconciliation |
| ReconcileCloudPlayerID | STRING | Cloud-stored player ID during reconciliation |
| ReconcileLocalPlayerID | STRING | Local device player ID during reconciliation |
| ReconcileNimblePlayerID | STRING | Nimble service player ID during reconciliation |

## Action Values

| Action | Description |
|--------|-------------|
| `Seen` | Registration prompt was displayed |
| `RegisterClicked` | Player clicked to register |
| `LoginSuccess` | Player successfully logged in |
| `LoginFailedOrClosed` | Login failed or was closed by player |
| `Reconciled` | Account reconciliation completed |
| `EmailRegistratedOTPSent` | OTP sent for email registration |
| `EmailRegistrationFailed` | Email registration failed |
| `Verified` | Email verification succeeded |
| `VerificationFailed` | Email verification failed |

## Key Relationships

- **SessionID** links to Session and other per-session tables
- **PlayerID** links to all player-level tables
- **ReconcileSelectedPlayerID / ReconcileCloudPlayerID / ReconcileLocalPlayerID / ReconcileNimblePlayerID** reference PlayerIDs involved in reconciliation

## Notes


- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice).
- The reconciliation columns are only populated when `Action = 'Reconciled'`.
- This table tracks the EA account registration funnel and identity reconciliation flow.

## Sample Data Profile

*Based on 10,000 sample rows from 2026-05-07*

| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |
|--------|----------|----------------|----------------------|
| SESSIONID | 10,000 | 8,844 | (8,844 unique) |
| PLAYERID | 10,000 | 8,409 | (8,409 unique) |
| ACTION | 10,000 | 5 | `LoginFailedOrClosed`, `LoginSuccess`, `Reconciled`, `RegisterClicked`, `Seen` |
| RECONCILESELECTEDPLAYERID | 4,295 | 4,214 | (4,214 unique) |
| RECONCILECLOUDPLAYERID | 1,291 | 1,265 | (1,265 unique) |
| RECONCILELOCALPLAYERID | 4,295 | 4,277 | (4,277 unique) |
| RECONCILENIMBLEPLAYERID | 4,292 | 4,236 | (4,236 unique) |
