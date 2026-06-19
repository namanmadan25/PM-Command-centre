#!/bin/bash

run_curl() {
  local num=$1
  local label=$2
  local url=$3
  
  response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" "$url")
  body=$(echo "$response" | sed '$d')
  status=$(echo "$response" | tail -1 | sed 's/HTTP_STATUS://')
  
  # Truncate body to 800 chars
  body_preview="${body:0:800}"
  
  echo "=== #$num $label ==="
  echo "HTTP_STATUS: $status"
  echo "BODY (first 800 chars):"
  echo "$body_preview"
  echo ""
}

# Run all 12 in parallel
run_curl 1 "iOS sales (correct app id)" "https://api.sensortower.com/v1/ios/sales_report_estimates?app_ids=883393043&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 2 "iOS reviews (correct app id)" "https://api.sensortower.com/v1/ios/review/get_reviews?app_id=883393043&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 3 "iOS app metadata" "https://api.sensortower.com/v1/ios/apps/883393043?auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 4 "Android multi-app sales (NFSNL + CSR2 + Asphalt9)" "https://api.sensortower.com/v1/android/sales_report_estimates?app_ids=com.ea.game.nfs14_row,com.naturalmotion.customstreetracer2,com.gameloft.android.ANMP.GloftA9HM&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 5 "iOS multi-app sales (NFSNL + CSR2 + Asphalt9 + RR3)" "https://api.sensortower.com/v1/ios/sales_report_estimates?app_ids=883393043,1089053635,1270436220,556164008&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 6 "Android reviews NFSNL" "https://api.sensortower.com/v1/android/review/get_reviews?app_id=com.ea.game.nfs14_row&limit=20&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 7 "iOS reviews NFSNL with params" "https://api.sensortower.com/v1/ios/review/get_reviews?app_id=883393043&limit=20&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 8 "Android reviews CSR2" "https://api.sensortower.com/v1/android/review/get_reviews?app_id=com.naturalmotion.customstreetracer2&limit=10&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 9 "iOS rankings NFSNL" "https://api.sensortower.com/v1/ios/apps/app_rankings?app_ids=883393043&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 10 "Android rankings NFSNL" "https://api.sensortower.com/v1/android/apps/app_rankings?app_ids=com.ea.game.nfs14_row&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 11 "iOS metadata (duplicate check)" "https://api.sensortower.com/v1/ios/apps/883393043?auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &
run_curl 12 "Unified sales both platforms" "https://api.sensortower.com/v1/unified/sales_report_estimates?app_ids=883393043,com.ea.game.nfs14_row&date_granularity=daily&start_date=2026-04-15&end_date=2026-05-14&countries=WW&auth_token=ST0_euG6zxvo_RaRzsGQeAh7hL4" &

wait
