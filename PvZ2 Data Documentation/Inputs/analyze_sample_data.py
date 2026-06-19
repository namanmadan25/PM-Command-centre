"""
Analyze PvZ2 sample data Excel file and produce a JSON report
with column names, types, sample values, and distinct value counts
for each table — to be used for updating documentation.
"""

import pandas as pd
import json
import os
from datetime import datetime

EXCEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                          "PvZ2_Sample_Data_20260508.xlsx")
OUTPUT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                           "sample_data_analysis.json")

def analyze_sheet(df, sheet_name):
    """Analyze a single DataFrame and return column metadata."""
    info = {
        "sheet_name": sheet_name,
        "row_count": len(df),
        "col_count": len(df.columns),
        "columns": []
    }
    
    for col in df.columns:
        col_info = {
            "name": col,
            "dtype": str(df[col].dtype),
            "non_null_count": int(df[col].notna().sum()),
            "null_count": int(df[col].isna().sum()),
        }
        
        # Get distinct count
        n_distinct = df[col].nunique()
        col_info["distinct_count"] = int(n_distinct)
        
        # For low-cardinality columns, list all distinct values
        if n_distinct <= 50 and n_distinct > 0:
            vals = df[col].dropna().unique().tolist()
            # Convert to string for JSON serialization
            vals_str = []
            for v in sorted(str(x) for x in vals):
                if len(v) <= 100:  # skip very long values
                    vals_str.append(v)
            col_info["distinct_values"] = vals_str[:50]
        else:
            # For high-cardinality, just show a few samples
            samples = df[col].dropna().head(5).tolist()
            col_info["sample_values"] = [str(x)[:100] for x in samples]
        
        info["columns"].append(col_info)
    
    return info


def main():
    print(f"Reading {EXCEL_PATH}...")
    xls = pd.ExcelFile(EXCEL_PATH)
    
    all_results = {}
    
    for sheet_name in xls.sheet_names:
        print(f"  Analyzing {sheet_name}...", end=" ", flush=True)
        df = pd.read_excel(xls, sheet_name=sheet_name)
        result = analyze_sheet(df, sheet_name)
        all_results[sheet_name] = result
        print(f"OK ({result['row_count']} rows, {result['col_count']} cols)")
    
    # Write JSON report
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(all_results, f, indent=2, default=str)
    
    print(f"\nAnalysis saved to: {OUTPUT_PATH}")
    
    # Also print a summary to stdout for quick reference
    print("\n" + "="*80)
    print("COLUMN COMPARISON SUMMARY")
    print("="*80)
    for sheet_name, data in all_results.items():
        cols = [c["name"] for c in data["columns"]]
        print(f"\n{sheet_name} ({data['row_count']} rows, {data['col_count']} cols):")
        print(f"  Columns: {', '.join(cols)}")
        # Show low-cardinality columns with their values
        for c in data["columns"]:
            if "distinct_values" in c and c["distinct_count"] <= 25:
                print(f"    {c['name']} ({c['distinct_count']} values): {c['distinct_values']}")


if __name__ == "__main__":
    main()
