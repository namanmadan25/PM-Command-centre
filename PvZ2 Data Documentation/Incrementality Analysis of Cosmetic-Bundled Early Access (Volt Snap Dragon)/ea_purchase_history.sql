WITH marketschedule AS (
    SELECT DISTINCT
        startdatetime,
        enddatetime,
        name,
        ios_sku,
        android_sku,
        TRIM(REGEXP_SUBSTR(name, 'Purchase[[:space:]]+([^:]+)[[:space:]]*:', 1, 1, 'e', 1)) AS plant_name
    FROM slingshot.pvz2.marketschedule_import
    WHERE name ILIKE '%early%'
      AND NOT(comment ILIKE ANY('%levelup%','%lvlup%'))
),

purchased AS (
    SELECT DISTINCT
        startdatetime,
        date,
        platform,
        name,
        plant_name,
        subtype,
        sku,
        pvzpopcapid,
        dollaramount,
        DENSE_RANK() OVER (ORDER BY startdatetime) AS ea_seq
    FROM slingshot.pvz2.ecomm a
    JOIN (
        SELECT DISTINCT
            startdatetime,
            enddatetime,
            name,
            TRIM(REGEXP_SUBSTR(name, 'Purchase[[:space:]]+([^:]+)[[:space:]]*:', 1, 1, 'e', 1)) AS plant_name,
            ios_sku,
            android_sku
        FROM slingshot.pvz2.marketschedule_import
        WHERE name ILIKE '%early%'
          AND NOT(comment ILIKE ANY('%levelup%','%lvlup%'))
    ) b
        ON (CASE WHEN a.platform = 'ios' THEN TRIM(sku) = TRIM(ios_sku) ELSE TRIM(sku) = TRIM(android_sku) END)
       AND (a.date BETWEEN startdatetime AND enddatetime)
    WHERE b.startdatetime >= '2023-01-01'
      AND validtransaction = TRUE
),

-----------------------------------------------------------------------
-- For each player × EA, check if they purchased the 3 immediately
-- prior EA plants (ea_seq - 1, ea_seq - 2, ea_seq - 3)
-----------------------------------------------------------------------
player_ea_purchases AS (
    SELECT DISTINCT pvzpopcapid, ea_seq
    FROM purchased
),

prior_3_flag AS (
    SELECT
        cur.pvzpopcapid,
        cur.ea_seq,
        COUNT(DISTINCT prior.ea_seq) AS prior_3_count
    FROM player_ea_purchases cur
    LEFT JOIN player_ea_purchases prior
        ON cur.pvzpopcapid = prior.pvzpopcapid
       AND prior.ea_seq BETWEEN cur.ea_seq - 3 AND cur.ea_seq - 1
    GROUP BY 1, 2
),

base AS (
    SELECT DISTINCT
        p.startdatetime,
        p.pvzpopcapid,
        p.platform,
        p.plant_name,
        p.sku,
        p.ea_seq,
        RANK() OVER (PARTITION BY p.pvzpopcapid ORDER BY p.startdatetime ASC) AS purchase_rnk,
        f.lifetime_spender,
        f.age_bucket,
        p.dollaramount,
        CASE WHEN pf.prior_3_count = 3 THEN 'Yes' ELSE 'No' END AS last_3_purchase
    FROM purchased p
    JOIN slingshot.pvz2.fact_committed_player_dly_vw f
        ON p.date = f.date
       AND p.pvzpopcapid = f.pvzpopcapid
       AND p.platform = f.platform
    LEFT JOIN prior_3_flag pf
        ON p.pvzpopcapid = pf.pvzpopcapid
       AND p.ea_seq = pf.ea_seq
)

SELECT DISTINCT *
FROM base;
