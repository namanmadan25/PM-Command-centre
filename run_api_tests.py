#!/usr/bin/env python3
import subprocess
import threading
import re
from concurrent.futures import ThreadPoolExecutor, as_completed

urls = [
    (1, "iOS sales (correct app id)", "https://api.sensortower.com/v1/ios/sales_report_estimates?app_ids=883393043&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (2, "iOS reviews (correct app id)", "https://api.sensortower.com/v1/ios/review/get_reviews?app_id=883393043&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (3, "iOS app metadata", "https://api.sensortower.com/v1/ios/apps/883393043?auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (4, "Android multi-app sales (PVZ2 + CSR2 + Asphalt9)", "https://api.sensortower.com/v1/android/sales_report_estimates?app_ids=com.ea.game.pvz2_row,com.naturalmotion.customstreetracer2,com.gameloft.android.ANMP.GloftA9HM&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (5, "iOS multi-app sales (PVZ2 + CSR2 + Asphalt9 + RR3)", "https://api.sensortower.com/v1/ios/sales_report_estimates?app_ids=883393043,1089053635,1270436220,556164008&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (6, "Android reviews PVZ2", "https://api.sensortower.com/v1/android/review/get_reviews?app_id=com.ea.game.pvz2_row&limit=20&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (7, "iOS reviews PVZ2 with params", "https://api.sensortower.com/v1/ios/review/get_reviews?app_id=883393043&limit=20&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (8, "Android reviews CSR2", "https://api.sensortower.com/v1/android/review/get_reviews?app_id=com.naturalmotion.customstreetracer2&limit=10&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (9, "iOS rankings PVZ2", "https://api.sensortower.com/v1/ios/apps/app_rankings?app_ids=883393043&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (10, "Android rankings PVZ2", "https://api.sensortower.com/v1/android/apps/app_rankings?app_ids=com.ea.game.pvz2_row&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (11, "iOS metadata (duplicate check)", "https://api.sensortower.com/v1/ios/apps/883393043?auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
    (12, "Unified sales both platforms", "https://api.sensortower.com/v1/unified/sales_report_estimates?app_ids=883393043,com.ea.game.pvz2_row&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4"),
]

results = {}

def run_curl(num, label, url):
    try:
        cmd = f'curl -s -w "\\nHTTP_STATUS:%{{http_code}}" "{url}"'
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=30)
        output = result.stdout
        
        # Parse status and body
        lines = output.split('\n')
        status_line = lines[-1] if lines[-1].startswith('HTTP_STATUS:') else ''
        status = status_line.replace('HTTP_STATUS:', '').strip() if status_line else 'ERROR'
        
        # Body is everything except the last status line
        body_lines = lines[:-1] if status_line else lines
        body = '\n'.join(body_lines).strip()
        
        # Truncate to 800 chars
        body_preview = body[:800] if body else ''
        
        results[num] = {
            'num': num,
            'label': label,
            'status': status,
            'body': body_preview
        }
    except subprocess.TimeoutExpired:
        results[num] = {
            'num': num,
            'label': label,
            'status': 'TIMEOUT',
            'body': 'Request timed out after 30 seconds'
        }
    except Exception as e:
        results[num] = {
            'num': num,
            'label': label,
            'status': 'ERROR',
            'body': f'Error: {str(e)}'
        }

# Run all requests in parallel
with ThreadPoolExecutor(max_workers=12) as executor:
    futures = []
    for num, label, url in urls:
        future = executor.submit(run_curl, num, label, url)
        futures.append(future)
    
    # Wait for all to complete
    for future in as_completed(futures):
        future.result()

# Sort and display results
for num in sorted(results.keys()):
    r = results[num]
    print(f"=== #{r['num']} {r['label']} ===")
    print(f"HTTP_STATUS: {r['status']}")
    print("BODY (first 800 chars):")
    print(r['body'])
    print()
