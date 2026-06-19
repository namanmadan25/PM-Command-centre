/*
  Max Win Streak per Player per Date, Platform & Game Mode (Last 10 Days)
  
  A "streak" = consecutive wins without any loss/resign/quit in between.
  Uses the row-number-difference technique to identify streak groups.
  
  Source: SLINGSHOT.PVZ2.NEW_LEVEL_VW  (view on NEW_LEVEL with GAME_MODE column)
  Game modes: adventure, arena, dangerroom_gametime, lod, lte_gametime,
              others, pennys, quest, vasebreaker_gametime
*/

WITH outcomes AS (
    -- Get all completed level attempts (win or loss/quit/resign) per player & game mode
    SELECT
        PlayerID,
        GAME_MODE,
        Date,
        OSName                                     AS platform,
        COALESCE(CompleteTime, SetStartTime, Date)  AS event_ts,
        Action,
        CASE WHEN Action = 'won' THEN 1 ELSE 0 END AS is_win
    FROM SLINGSHOT.PVZ2.NEW_LEVEL_VW
    WHERE Date >= CURRENT_DATE - 10
      AND Action IN ('won', 'lost', 'resigned', 'quit')
      AND GAME_MODE IS NOT NULL
),

numbered AS (
    -- Two row numbers: one over ALL outcomes, one over WINS only
    -- The difference is constant within a consecutive-win streak
    SELECT
        PlayerID,
        GAME_MODE,
        Date,
        platform,
        event_ts,
        is_win,
        ROW_NUMBER() OVER (
            PARTITION BY PlayerID, GAME_MODE, Date, platform
            ORDER BY event_ts
        ) AS rn_all,
        ROW_NUMBER() OVER (
            PARTITION BY PlayerID, GAME_MODE, Date, platform, is_win
            ORDER BY event_ts
        ) AS rn_win
    FROM outcomes
),

streaks AS (
    -- Group consecutive wins using the difference trick
    SELECT
        PlayerID,
        GAME_MODE,
        Date,
        platform,
        (rn_all - rn_win)  AS streak_grp,
        COUNT(*)            AS streak_length
    FROM numbered
    WHERE is_win = 1
    GROUP BY PlayerID, GAME_MODE, Date, platform, streak_grp
)

SELECT
    Date,
    platform,
    PlayerID,
    GAME_MODE,
    MAX(streak_length) AS max_win_streak
FROM streaks
GROUP BY Date, platform, PlayerID, GAME_MODE
ORDER BY Date, platform, max_win_streak DESC, PlayerID
LIMIT 500;
