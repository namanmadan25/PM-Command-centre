"""
PvZ2 Snowflake Sample Data Exporter
Fetches 10000 sample rows from each PvZ2 analytics table and saves them
as separate sheets in a single Excel file.
Uses SSO (externalbrowser) authentication.
"""

import snowflake.connector
import pandas as pd
from datetime import datetime
import os

# ─── Snowflake Connection Config ───
SF_CONFIG = {
    "account": "glumobile.us-east-1",
    "user": "ABHISHEK_PANGAVHANE",
    "authenticator": "externalbrowser",
    "warehouse": "POPCAP_WH_S",
    "database": "SLINGSHOT",
    "schema": "PVZ2",
    "role": "POPCAP_READ",
}

# ─── Tables and their queries ───
# Tables with a DATE column use date filter for recent data
# Tables without DATE column (views, etc.) just use LIMIT
TABLES = {
    # --- NEW Telemetry Tables ---
    "NEW_SESSION":          "SELECT * FROM SLINGSHOT.PVZ2.NEW_SESSION WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_DEVICEINFO":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_DEVICEINFO WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_PLAYERINFO":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_PLAYERINFO WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_ENTEREDGAME":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_ENTEREDGAME WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_LEVEL":            "SELECT * FROM SLINGSHOT.PVZ2.NEW_LEVEL WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_LEVELTEAM":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_LEVELTEAM WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_LEVELSTATS":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_LEVELSTATS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_SKUPURCHASE":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_SKUPURCHASE WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_CURRENCYADJ":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_CURRENCYADJ WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_UIACTION":         "SELECT * FROM SLINGSHOT.PVZ2.NEW_UIACTION WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_ABTESTING":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_ABTESTING WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_ACCOUNTREGISTRATIONSTATUS": "SELECT * FROM SLINGSHOT.PVZ2.NEW_ACCOUNTREGISTRATIONSTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_ADPLAY":           "SELECT * FROM SLINGSHOT.PVZ2.NEW_ADPLAY WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_AGEGATE":          "SELECT * FROM SLINGSHOT.PVZ2.NEW_AGEGATE WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_CALENDAR":         "SELECT * FROM SLINGSHOT.PVZ2.NEW_CALENDAR WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_FTUESTATUS":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_FTUESTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_JOUSTMATCH":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_JOUSTMATCH WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_LODSTATUS":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_LODSTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_LTESTATUS":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_LTESTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_MEMORYINFO2":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_MEMORYINFO2 WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_MESSAGING":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_MESSAGING WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_OFFERFUNNEL":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_OFFERFUNNEL WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_PLANTOWNERSHIP":   "SELECT * FROM SLINGSHOT.PVZ2.NEW_PLANTOWNERSHIP WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_PLANTPROGRESSION": "SELECT * FROM SLINGSHOT.PVZ2.NEW_PLANTPROGRESSION WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_POWERUPUSED":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_POWERUPUSED WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_QUESTSTATUS":      "SELECT * FROM SLINGSHOT.PVZ2.NEW_QUESTSTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_RAPSTATUS":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_RAPSTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_RIFTSTATUS":       "SELECT * FROM SLINGSHOT.PVZ2.NEW_RIFTSTATUS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "NEW_ZENGARDEN":        "SELECT * FROM SLINGSHOT.PVZ2.NEW_ZENGARDEN WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    # --- FACT Tables ---
    "FACT_COMMITTED_PLAYER": "SELECT * FROM SLINGSHOT.PVZ2.FACT_COMMITTED_PLAYER_DLY_VW WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "FACT_CURRBAL_DAILY":   "SELECT * FROM SLINGSHOT.PVZ2.FACT_CURRENCYBALANCE_DAILY WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "FACT_PLAYER_DM":       "SELECT * FROM SLINGSHOT.PVZ2.FACT_PLAYER_DM_VW LIMIT 10000",
    "FACT_GAMESPLAYED":     "SELECT * FROM SLINGSHOT.PVZ2.FACT_GAMESPLAYED_DAILY WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "FACT_APPTIME":         "SELECT * FROM SLINGSHOT.PVZ2.FACT_APPTIME WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "SKUPURCHASE_VALID":    "SELECT * FROM SLINGSHOT.PVZ2.SKUPURCHASE_VALID WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "ECOMM":                "SELECT * FROM SLINGSHOT.PVZ2.ECOMM WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
    "PVZ2_CHEATERS":        "SELECT * FROM SLINGSHOT.PVZ2.PVZ2_CHEATERS WHERE date >= CURRENT_DATE - 1 LIMIT 10000",
}

OUTPUT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_FILE = os.path.join(OUTPUT_DIR, f"PvZ2_Sample_Data_{datetime.now().strftime('%Y%m%d')}.xlsx")


def main():
    print("Connecting to Snowflake (SSO - browser will open for auth)...")
    conn = snowflake.connector.connect(**SF_CONFIG)
    print("Connected successfully!\n")

    results = {}
    failed = []

    for sheet_name, query in TABLES.items():
        print(f"  Fetching {sheet_name}...", end=" ", flush=True)
        try:
            cur = conn.cursor()
            cur.execute(query)
            df = cur.fetch_pandas_all()
            rows = len(df)
            results[sheet_name] = df
            print(f"OK ({rows} rows, {len(df.columns)} cols)")
        except Exception as e:
            error_msg = str(e).split("\n")[0][:100]
            print(f"FAILED: {error_msg}")
            failed.append((sheet_name, error_msg))
        finally:
            cur.close()

    conn.close()
    print(f"\nSnowflake connection closed.")

    # Write to Excel — each table as a separate sheet
    if not results:
        print("\nNo data fetched. Nothing to write.")
    else:
        print(f"\nWriting to {OUTPUT_FILE}...")
        with pd.ExcelWriter(OUTPUT_FILE, engine="openpyxl") as writer:
            for sheet_name, df in results.items():
                # Excel sheet names max 31 chars
                safe_name = sheet_name[:31]
                df.to_excel(writer, sheet_name=safe_name, index=False)
                print(f"  Sheet '{safe_name}': {len(df)} rows")

        print(f"\nDone! {len(results)} tables saved to: {OUTPUT_FILE}")
    if failed:
        print(f"\n{len(failed)} tables failed:")
        for name, err in failed:
            print(f"  - {name}: {err}")


if __name__ == "__main__":
    main()
