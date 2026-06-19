"""Add date filtering best practice note to all table docs."""
import os, re

TABLES_DIR = os.path.join(os.path.dirname(__file__), '..', 'tables')
NOTE = "- **Always filter on `Date`, not `partition_date`**, for accurate event-time analysis. See [03_common_elements.md](../03_common_elements.md#important-date-filtering-best-practice)."

updated = []
skipped = []

for fname in sorted(os.listdir(TABLES_DIR)):
    if not fname.endswith('.md'):
        continue
    fpath = os.path.join(TABLES_DIR, fname)
    with open(fpath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Skip if already has the note
    if 'Always filter on `Date`, not `partition_date`' in content:
        skipped.append(fname)
        continue

    # Find the "## Notes" section and append the note after the first bullet point line
    # Strategy: find "## Notes" header, then insert the note as the first bullet
    notes_match = re.search(r'(## Notes\s*\n)', content)
    if notes_match:
        insert_pos = notes_match.end()
        content = content[:insert_pos] + '\n' + NOTE + '\n' + content[insert_pos:]
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(content)
        updated.append(fname)
    else:
        skipped.append(fname + ' (no ## Notes section)')

print(f"Updated {len(updated)} files:")
for f in updated:
    print(f"  ✓ {f}")
if skipped:
    print(f"\nSkipped {len(skipped)} files:")
    for f in skipped:
        print(f"  - {f}")
