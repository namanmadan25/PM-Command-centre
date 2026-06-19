"""
Update PvZ2 table documentation based on actual sample data analysis.
Reads the JSON analysis and updates each markdown file with:
1. Missing columns added to the column table
2. Observed enum/categorical values added/updated
3. Sample Data Profile section added at the bottom
"""

import json
import os
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLES_DIR = os.path.join(BASE_DIR, "tables")
ANALYSIS_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sample_data_analysis.json")

# Map sheet names to markdown filenames
SHEET_TO_FILE = {
    "NEW_SESSION": "Session.md",
    "NEW_DEVICEINFO": "DeviceInfo.md",
    "NEW_PLAYERINFO": "PlayerInfo.md",
    "NEW_ENTEREDGAME": "EnteredGame.md",
    "NEW_LEVEL": "Level.md",
    "NEW_LEVELTEAM": "LevelTeam.md",
    "NEW_LEVELSTATS": "LevelStats.md",
    "NEW_SKUPURCHASE": "SKUPurchase.md",
    "NEW_CURRENCYADJ": "CurrencyAdj.md",
    "NEW_UIACTION": "UIAction.md",
    "NEW_ABTESTING": "ABTesting.md",
    "NEW_ACCOUNTREGISTRATIONSTATUS": "AccountRegistrationStatus.md",
    "NEW_ADPLAY": "AdPlay.md",
    "NEW_AGEGATE": "AgeGate.md",
    "NEW_CALENDAR": "Calendar.md",
    "NEW_FTUESTATUS": "FTUEStatus.md",
    "NEW_JOUSTMATCH": "JoustMatch.md",
    "NEW_LODSTATUS": "LODStatus.md",
    "NEW_LTESTATUS": "LTEStatus.md",
    "NEW_MEMORYINFO2": "MemoryInfo2.md",
    "NEW_MESSAGING": "Messaging.md",
    "NEW_OFFERFUNNEL": "OfferFunnel.md",
    "NEW_PLANTOWNERSHIP": "PlantOwnership.md",
    "NEW_PLANTPROGRESSION": "PlantProgression.md",
    "NEW_POWERUPUSED": "PowerUpUsed.md",
    "NEW_QUESTSTATUS": "QuestStatus.md",
    "NEW_RAPSTATUS": "RAPStatus.md",
    "NEW_RIFTSTATUS": "RiftStatus.md",
    "NEW_ZENGARDEN": "ZenGarden.md",
    "FACT_COMMITTED_PLAYER": "FACT_COMMITTED_PLAYER_DLY.md",
    "FACT_CURRBAL_DAILY": "FACT_CURRENCYBALANCE_DAILY.md",
    "FACT_PLAYER_DM": "FACT_PLAYER_DM.md",
    "FACT_GAMESPLAYED": "FACT_GAMESPLAYED_DAILY.md",
    "FACT_APPTIME": "FACT_APPTIME.md",
    "SKUPURCHASE_VALID": "SKUPURCHASE_VALID.md",
    "ECOMM": "ECOMM.md",
    "PVZ2_CHEATERS": "PVZ2_CHEATERS.md",
}

# Common columns (present in most tables, documented in 03_common_elements.md)
COMMON_COLS = {"DATE", "TIME", "PARTITION_DATE", "OSNAME", "PRODUCTVERSION", "CLIENTVERSIONCODE"}


def extract_documented_columns(content):
    """Extract column names from the markdown column table."""
    cols = set()
    # Match lines like: | ColumnName | TYPE | description |
    for m in re.finditer(r'^\|\s*(\w+)\s*\|', content, re.MULTILINE):
        name = m.group(1).strip()
        if name.lower() not in ('column', '--------', ''):
            cols.add(name.upper())
    return cols


def format_enum_section(col_name, values, max_show=30):
    """Format an enum values section for a column."""
    display_name = col_name.replace("_", " ").title().replace(" ", "")
    lines = []
    shown = values[:max_show]
    for v in shown:
        lines.append(f"| `{v}` |")
    if len(values) > max_show:
        lines.append(f"| *... and {len(values) - max_show} more* |")
    return lines


def build_sample_profile(data):
    """Build the Sample Data Profile section."""
    lines = []
    lines.append("")
    lines.append("## Sample Data Profile")
    lines.append("")
    lines.append(f"*Based on {data['row_count']:,} sample rows from {data.get('sample_date', '2026-05-07')}*")
    lines.append("")
    lines.append("| Column | Non-Null | Distinct Count | Top Values (if ≤ 25) |")
    lines.append("|--------|----------|----------------|----------------------|")
    
    for col in data["columns"]:
        name = col["name"]
        if name in COMMON_COLS:
            continue
        nn = col["non_null_count"]
        dc = col["distinct_count"]
        
        if "distinct_values" in col and dc <= 25:
            # Show top values inline
            vals = col["distinct_values"][:10]
            vals_str = ", ".join(f"`{v}`" for v in vals)
            if len(col.get("distinct_values", [])) > 10:
                vals_str += f" ... ({dc} total)"
        else:
            vals_str = f"({dc:,} unique)"
        
        lines.append(f"| {name} | {nn:,} | {dc:,} | {vals_str} |")
    
    return lines


def update_doc(sheet_name, data, md_path):
    """Update a single markdown doc with sample data insights."""
    with open(md_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original = content
    changes = []
    
    # 1. Get documented columns
    doc_cols = extract_documented_columns(content)
    actual_cols = set(c["name"] for c in data["columns"])
    # Also include common cols as "documented" since they reference 03_common_elements
    effective_doc_cols = doc_cols | COMMON_COLS
    
    # 2. Find missing columns (in data but not in docs)
    missing = actual_cols - effective_doc_cols
    
    # 3. If there are missing columns, add them to the column table
    if missing:
        changes.append(f"  Added {len(missing)} missing columns: {', '.join(sorted(missing))}")
        
        # Build new rows to insert at the end of the column table
        new_rows = []
        for col_info in data["columns"]:
            if col_info["name"] in missing:
                name = col_info["name"]
                dtype = col_info["dtype"].upper().replace("OBJECT", "STRING").replace("FLOAT64", "FLOAT").replace("INT64", "INT").replace("BOOL", "BOOLEAN")
                if "datetime" in col_info["dtype"].lower():
                    dtype = "TIMESTAMP"
                
                # Generate description based on name and observed values
                desc = _infer_description(name, col_info)
                new_rows.append(f"| {name} | {dtype} | {desc} |")
        
        if new_rows:
            # Find the Columns table specifically:
            # Look for "## Columns" heading, then find the table under it
            col_heading = re.search(r'^## Columns\s*$', content, re.MULTILINE)
            if col_heading:
                # Find the header row: | Column | Type | Description |
                header_match = re.search(r'\| Column \| Type \| Description \|', content[col_heading.start():])
                if header_match:
                    table_start = col_heading.start() + header_match.start()
                    # Find the end of this specific table (first blank line after header)
                    remaining = content[table_start:]
                    table_lines = remaining.split('\n')
                    insert_after_line = 0
                    for i, line in enumerate(table_lines):
                        if i < 2:  # Skip header and separator
                            continue
                        if line.strip().startswith('|'):
                            insert_after_line = i
                        else:
                            break
                    
                    # Calculate the exact insertion position
                    pos = table_start
                    for i in range(insert_after_line + 1):
                        pos = content.index('\n', pos) + 1 if i > 0 else pos + len(table_lines[0]) + 1
                    
                    # Recalculate more reliably
                    lines_before = content[:table_start].split('\n')
                    all_lines = content.split('\n')
                    table_start_line = len(lines_before) - 1
                    last_col_line = table_start_line + insert_after_line
                    
                    new_content = "\n".join(new_rows)
                    all_lines.insert(last_col_line + 1, new_content)
                    content = "\n".join(all_lines)
    
    # 4. Remove old Sample Data Profile if it exists (so we can regenerate)
    content = re.sub(r'\n## Sample Data Profile\n.*', '', content, flags=re.DOTALL)
    
    # 5. Build and append Sample Data Profile
    if data["row_count"] > 0:
        profile_lines = build_sample_profile(data)
        content = content.rstrip() + "\n" + "\n".join(profile_lines) + "\n"
        changes.append("  Added/updated Sample Data Profile section")
    
    # 6. Write updated file
    if content != original:
        with open(md_path, 'w', encoding='utf-8') as f:
            f.write(content)
        return changes
    return []


def _infer_description(name, col_info):
    """Infer a description for a column based on its name and data."""
    name_lower = name.lower()
    
    descriptions = {
        "profilecount": "Number of profiles on device",
        "currentprofileindex": "Index of current active profile",
        "adsfreetoken": "Whether player has an ads-free token (0=no, 1=yes)",
        "ltebonusboost": "Whether LTE bonus boost is active (0=no, 1=yes)",
        "leagueid": "Arena league tier identifier",
        "eventtype": "Type of thymed event",
        "difficulty": "Event difficulty setting",
        "tiervalue": "Event tier value",
        "messagecategory": "Category of the message",
        "marketschedulename": "Market schedule/sale name",
        "questtype": "Type of quest",
        "is2xreward": "Whether 2x reward is active (0=no, 1=yes)",
        "calendarname": "Calendar event name",
        "nimble_localized_revenue": "Revenue amount localized by Nimble",
        "transaction_desc": "Transaction description",
        "validtransaction": "Whether the transaction is validated",
        "synergyid": "Cross-platform Synergy identifier",
        "personaid": "EA Persona identifier",
        "dollaramount": "USD dollar amount of the transaction",
        "jailbroken": "Whether the device is jailbroken/rooted",
        "transactioncount": "Number of transactions",
        "uiplacement": "UI location where the purchase was made",
        "marketscheduleid": "Market schedule identifier",
        "category": "Plant progression category",
    }
    
    if name_lower in descriptions:
        return descriptions[name_lower]
    
    # Try to infer from observed values
    if "distinct_values" in col_info:
        vals = col_info["distinct_values"]
        if set(vals) <= {"True", "False", "0", "1", "0.0", "1.0"}:
            return f"Boolean flag"
    
    return f"*(discovered in sample data)*"


def main():
    # Load analysis
    with open(ANALYSIS_PATH, 'r', encoding='utf-8') as f:
        analysis = json.load(f)
    
    print(f"Loaded analysis for {len(analysis)} tables")
    print(f"Tables dir: {TABLES_DIR}")
    print()
    
    total_changes = 0
    
    for sheet_name, md_file in SHEET_TO_FILE.items():
        md_path = os.path.join(TABLES_DIR, md_file)
        
        if sheet_name not in analysis:
            print(f"  SKIP {sheet_name}: not in analysis")
            continue
        
        if not os.path.exists(md_path):
            print(f"  SKIP {md_file}: file not found")
            continue
        
        data = analysis[sheet_name]
        data["sample_date"] = "2026-05-07"
        
        changes = update_doc(sheet_name, data, md_path)
        
        if changes:
            print(f"  UPDATED {md_file}:")
            for c in changes:
                print(f"    {c}")
            total_changes += 1
        else:
            print(f"  OK {md_file}: no changes needed")
    
    print(f"\nDone! Updated {total_changes} files.")


if __name__ == "__main__":
    main()
