"""Quick probe of SLINGSHOT.PVZ2.NEW_LEVEL_VW — column names + sample values."""
import snowflake.connector
import json

conn = snowflake.connector.connect(
    account="glumobile.us-east-1",
    user="ABHISHEK_PANGAVHANE",
    authenticator="externalbrowser",
    warehouse="POPCAP_WH_S",
    database="SLINGSHOT",
    schema="PVZ2",
    role="POPCAP_READ",
)

cur = conn.cursor()

# 1. Column metadata
cur.execute("SELECT * FROM SLINGSHOT.PVZ2.NEW_LEVEL_VW LIMIT 0")
cols = [desc[0] for desc in cur.description]
print("COLUMNS:", json.dumps(cols, indent=2))

# 2. Sample rows
cur.execute("""
    SELECT *
    FROM SLINGSHOT.PVZ2.NEW_LEVEL_VW
    WHERE partition_date = CURRENT_DATE - 1
    LIMIT 5
""")
rows = cur.fetchall()
for r in rows:
    print(dict(zip(cols, [str(v) for v in r])))

# 3. Distinct game_mode values
cur.execute("""
    SELECT DISTINCT game_mode
    FROM SLINGSHOT.PVZ2.NEW_LEVEL_VW
    WHERE partition_date >= CURRENT_DATE - 5
    ORDER BY game_mode
""")
modes = [r[0] for r in cur.fetchall()]
print("\nDISTINCT game_mode values:", json.dumps(modes, indent=2))

cur.close()
conn.close()
