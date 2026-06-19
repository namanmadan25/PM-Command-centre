#!/usr/bin/env python
import os
import sys

directories = [
    r'c:\Projects\PM CC\app',
    r'c:\Projects\PM CC\app\(dashboard)',
    r'c:\Projects\PM CC\app\(dashboard)\forecast',
    r'c:\Projects\PM CC\app\(dashboard)\community',
    r'c:\Projects\PM CC\app\(dashboard)\dashboards',
    r'c:\Projects\PM CC\app\(dashboard)\queries',
    r'c:\Projects\PM CC\app\(dashboard)\external',
    r'c:\Projects\PM CC\app\(dashboard)\settings',
    r'c:\Projects\PM CC\components\layout',
    r'c:\Projects\PM CC\components\widgets',
    r'c:\Projects\PM CC\components\modules\dashboard',
    r'c:\Projects\PM CC\components\modules\forecast',
    r'c:\Projects\PM CC\components\modules\community',
    r'c:\Projects\PM CC\components\modules\snowflake',
    r'c:\Projects\PM CC\components\modules\external',
    r'c:\Projects\PM CC\components\modules\settings',
    r'c:\Projects\PM CC\components\ui',
    r'c:\Projects\PM CC\lib\types',
    r'c:\Projects\PM CC\lib\services\mock',
    r'c:\Projects\PM CC\hooks',
    r'c:\Projects\PM CC\store',
    r'c:\Projects\PM CC\public',
]

created = 0
failed = 0

for dir_path in directories:
    try:
        os.makedirs(dir_path, exist_ok=True)
        created += 1
        print(f"✓ {dir_path}")
    except Exception as e:
        print(f"✗ ERROR creating {dir_path}: {e}")
        failed += 1

print(f"\n{'='*60}")
print(f"Successfully created/verified: {created} directories")
if failed > 0:
    print(f"Failed: {failed} directories")
    sys.exit(1)
else:
    print("All directories created successfully!")
    sys.exit(0)
