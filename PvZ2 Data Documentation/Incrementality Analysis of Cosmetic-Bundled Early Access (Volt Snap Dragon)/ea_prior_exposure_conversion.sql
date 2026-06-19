/*
 * Incrementality Analysis: Cosmetic-Bundled Early Access
 * -------------------------------------------------------
 * For each EA plant release (last 12 months, sliding window), identifies players who:
 *   - Saw the offer for 1, 2, or 3 PRIOR EA plants
 *   - Did NOT purchase ANY of those prior EA offers
 *   - Then checks if they purchased the CURRENT EA plant
 *
 * Designed for Tableau: aggregate rows with filter dimensions.
 * Filters: Lifetime_Spender, Age_Bucket, Platform, Committed
 * (Player dimension status as of the last day of each EA sale period)
 *
 * Key tables:
 *   - slingshot.pvz2.marketschedule_import   → EA offer schedule (SKUs, date ranges)
 *   - slingshot.pvz2.new_offerfunnel          → Impressions (action = 'OfferShown')
 *   - slingshot.pvz2.ecomm                    → Validated purchases
 *   - slingshot.pvz2.fact_committed_player_dly_vw → Player dimension filters
 *
 * Join logic: OfferFunnel / ECOMM → marketschedule on SKU (platform-aware) + date range
 * PlayerID in new_offerfunnel = PvZPopCapID in ECOMM / FACT tables
 */

WITH brainstem_marketschedule AS (
    -- Manually adding brainstem Marketschedule because its not part of Marketschedule anymore because of AB test
    SELECT
        '2025-10-20'::DATE AS STARTDATETIME,
        '2025-11-03'::DATE AS ENDDATETIME,
        'Purchase Brain Stem : Early Access' AS NAME,
        'brainstem_earlyaccess_plant_unlock_t20_A' AS IOS_SKU,
        'brainstem_earlyaccess_plant_unlock_t20_A' AS ANDROID_SKU,
        'Brain Stem' AS Plant_Name

    UNION ALL

    SELECT
        '2025-10-20'::DATE,
        '2025-11-03'::DATE,
        'Purchase Brain Stem : Early Access',
        'brainstem_earlyaccess_plant_unlock_t20_B',
        'brainstem_earlyaccess_plant_unlock_t20_B',
        'Brain Stem'
),

marketschedule AS (
    SELECT DISTINCT
        startdatetime,
        enddatetime,
        name,
        ios_sku,
        android_sku,
        TRIM(REGEXP_SUBSTR(name, 'Purchase[[:space:]]+([^:]+)[[:space:]]*:', 1, 1, 'e', 1)) AS plant_name
    FROM slingshot.pvz2.marketschedule_import
    WHERE name ILIKE '%early%'
      AND NOT (comment ILIKE ANY ('%levelup%', '%lvlup%')) -- removing level up offers

    UNION ALL

    SELECT * FROM brainstem_marketschedule
),

ea_ranked AS (
    -- Sequential ranking by start date (1 = earliest EA in window)
    SELECT *,
           DENSE_RANK() OVER (ORDER BY startdatetime) AS ea_seq
    FROM marketschedule
),

-----------------------------------------------------------------------
-- IMPRESSIONS: Distinct players who saw ≥1 impression per EA offer
-----------------------------------------------------------------------
impressions AS (
    SELECT DISTINCT
        f.playerid,
        e.ea_seq,
        e.name           AS ea_name,
        e.startdatetime,
        e.enddatetime
    FROM slingshot.pvz2.new_offerfunnel f
    JOIN ea_ranked e
        ON (
            (LOWER(f.osname) = 'ios'  AND TRIM(f.sku) = TRIM(e.ios_sku))
            OR
            (LOWER(f.osname) != 'ios' AND TRIM(f.sku) = TRIM(e.android_sku))
        )
        AND f.date BETWEEN e.startdatetime::DATE AND e.enddatetime::DATE
    WHERE f.action = 'OfferShown'
      AND f.date >= DATEADD(month, -12, CURRENT_DATE)
),

-----------------------------------------------------------------------
-- PURCHASES: Distinct players who purchased each EA offer (validated)
-----------------------------------------------------------------------
purchases AS (
    SELECT DISTINCT
        a.pvzpopcapid    AS playerid,
        e.ea_seq,
        e.name           AS ea_name
    FROM slingshot.pvz2.ecomm a
    JOIN ea_ranked e
        ON (
            (a.platform = 'ios'  AND TRIM(a.sku) = TRIM(e.ios_sku))
            OR
            (a.platform != 'ios' AND TRIM(a.sku) = TRIM(e.android_sku))
        )
        AND a.date BETWEEN e.startdatetime::DATE AND e.enddatetime::DATE
    WHERE a.validtransaction = TRUE
      AND a.date >= DATEADD(month, -12, CURRENT_DATE)
),

-----------------------------------------------------------------------
-- PRIOR EXPOSURE (no purchase):
-- For each EA as "current", look at up to 3 prior EAs.
-- Keep only players who:
--   • Saw ≥1 prior EA offer
--   • Purchased ZERO of those prior EA offers
-----------------------------------------------------------------------
player_prior_summary AS (
    SELECT
        i.playerid,
        cur.ea_seq          AS current_ea_seq,
        cur.name            AS current_ea_name,
        cur.plant_name      AS current_plant_name,
        cur.startdatetime   AS current_ea_start,
        cur.enddatetime     AS current_ea_end,
        COUNT(DISTINCT i.ea_seq) AS prior_ea_seen_count
    FROM impressions i
    JOIN ea_ranked cur
        ON i.ea_seq <  cur.ea_seq            -- strictly prior
       AND i.ea_seq >= cur.ea_seq - 3        -- within last 3 EAs
    LEFT JOIN purchases p
        ON i.playerid = p.playerid
       AND i.ea_seq   = p.ea_seq             -- did they purchase THIS prior EA?
    GROUP BY 1, 2, 3, 4, 5, 6
    HAVING COUNT(DISTINCT p.ea_seq) = 0      -- purchased NONE of the prior EAs seen
),

-----------------------------------------------------------------------
-- CONVERSION FLAG: Did the player purchase the CURRENT EA?
-----------------------------------------------------------------------
with_conversion AS (
    SELECT
        s.playerid,
        s.current_ea_seq,
        s.current_ea_name,
        s.current_plant_name,
        s.current_ea_start,
        s.current_ea_end,
        s.prior_ea_seen_count,
        CASE WHEN p.playerid IS NOT NULL THEN 1 ELSE 0 END AS purchased_current_ea
    FROM player_prior_summary s
    LEFT JOIN purchases p
        ON s.playerid       = p.playerid
       AND s.current_ea_seq = p.ea_seq
),

-----------------------------------------------------------------------
-- PLAYER DIMENSIONS from FACT table
-- Uses the player's status on the last active day on or before the
-- EA sale end date (up to 30-day lookback for inactive players).
-----------------------------------------------------------------------
player_dims AS (
    SELECT playerid, current_ea_seq,
           lifetime_spender, age_bucket, platform, committed
    FROM (
        SELECT
            c.playerid,
            c.current_ea_seq,
            f.lifetime_spender,
            f.age_bucket,
            f.platform,
            f.committed,
            ROW_NUMBER() OVER (
                PARTITION BY c.playerid, c.current_ea_seq
                ORDER BY f.date DESC
            ) AS rn
        FROM with_conversion c
        JOIN slingshot.pvz2.fact_committed_player_dly_vw f
            ON c.playerid = f.pvzpopcapid
           AND f.date <= c.current_ea_end::DATE
           AND f.date >= DATEADD(day, -30, c.current_ea_end::DATE)
    )
    WHERE rn = 1
)

-----------------------------------------------------------------------
-- FINAL OUTPUT: Aggregated for Tableau
-----------------------------------------------------------------------
SELECT
    c.current_ea_name,
    c.current_plant_name,
    c.current_ea_seq,
    c.current_ea_start,
    c.current_ea_end,
    c.prior_ea_seen_count,
    c.purchased_current_ea,
    COALESCE(d.lifetime_spender, 'Unknown')  AS lifetime_spender,
    COALESCE(d.age_bucket, 'Unknown')        AS age_bucket,
    COALESCE(d.platform, 'Unknown')          AS platform,
    COALESCE(d.committed, 'Unknown')         AS committed,
    COUNT(DISTINCT c.playerid)               AS player_count
FROM with_conversion c
LEFT JOIN player_dims d
    ON c.playerid       = d.playerid
   AND c.current_ea_seq = d.current_ea_seq
GROUP BY 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
ORDER BY c.current_ea_seq, c.prior_ea_seen_count, c.purchased_current_ea;
