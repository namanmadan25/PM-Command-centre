-- Plant-wise daily rewarded video impressions from RAP placements with player segments
-- Join: NEW_ADPLAY (TransactionID) -> NEW_RAPSTATUS (TransactionID) -> FACT_COMMITTED_PLYR_DLY_VW (PlayerID, Date)

SELECT
    a.Date,
    r.SelectedItem AS Plant,
    f.lifetime_spender,
    f.age_bucket,
    f.platform,
    COUNT(*) AS impressions,
    COUNT(DISTINCT a.PlayerID) AS unique_players
FROM SLINGSHOT.PVZ2.NEW_ADPLAY a
INNER JOIN SLINGSHOT.PVZ2.NEW_RAPSTATUS r
    ON a.TransactionID = r.TransactionID
    and a.Date = r.Date
    and a.playerid=r.playerid
LEFT JOIN SLINGSHOT.PVZ2.fact_committed_player_dly_vw f
    ON a.PlayerID = f.pvzpopcapid
    AND a.Date = f.Date
WHERE a.AdType = 'rewardedvideo'
  AND a.LocationID LIKE 'easq_rentaplant_%'
  AND a.Result = 'Shown'
  AND r.Action = 'plantselected'
  AND r.SelectedItem IS NOT NULL
  AND a.Date >= current_date - 30
GROUP BY a.Date, r.SelectedItem, f.lifetime_spender, f.age_bucket, f.platform
ORDER BY a.Date, impressions DESC;
