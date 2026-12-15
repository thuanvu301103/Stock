CREATE OR REPLACE VIEW n8n_olap.v_derived_metrics AS
WITH sma_ad_data AS (
    SELECT 
        symbol,
        trade_date,
        SUM(ad) OVER (PARTITION BY symbol ORDER BY trade_date ASC ROWS BETWEEN 13 PRECEDING AND CURRENT ROW) / 14 AS sma_14_ad
    FROM n8n_olap.fact_technical_indicators FINAL
),
base_data AS (
    SELECT
        t.symbol AS symbol,
        t.trade_date AS trade_date,
        sma_20,
        sma_50,
        sma_100,
        
        -- Historical values for SMA 20
        lagInFrame(sma_20, 1) OVER w AS sma_20_lag_1,
        lagInFrame(sma_20, 5) OVER w AS sma_20_lag_5,
        
        -- Historical values for SMA 50
        lagInFrame(sma_50, 1) OVER w AS sma_50_lag_1,
        lagInFrame(sma_50, 5) OVER w AS sma_50_lag_5,
        
        -- Historical values for SMA 100
        lagInFrame(sma_100, 1) OVER w AS sma_100_lag_1,
        lagInFrame(sma_100, 5) OVER w AS sma_100_lag_5,

        -- Differential values for Crossover (Current t and Previous t-1)
        (sma_20 - sma_50) AS delta_sma_20_50,
        (lagInFrame(sma_20, 1) OVER w - lagInFrame(sma_50, 1) OVER w) AS delta_sma_20_50_lag_1,

        (sma_50 - sma_100) AS delta_sma_50_100,
        (lagInFrame(sma_50, 1) OVER w - lagInFrame(sma_100, 1) OVER w) AS delta_sma_50_100_lag_1,

        -- Current Price Values for Pivot Point Calculations (Lag 0)
        p.high AS high_price,
        p.low AS low_price,
        p.close AS close_price,

        -- Rolling 20-session high and low boundaries
        max(p.high) OVER (
            PARTITION BY t.symbol
            ORDER BY t.trade_date ASC
            ROWS BETWEEN 19 PRECEDING AND CURRENT ROW
        ) AS high_20,
        min(p.low) OVER (
            PARTITION BY t.symbol
            ORDER BY t.trade_date ASC
            ROWS BETWEEN 19 PRECEDING AND CURRENT ROW
        ) AS low_20,
        max(p.high) OVER (
            PARTITION BY t.symbol
            ORDER BY t.trade_date ASC
            ROWS BETWEEN 20 PRECEDING AND 1 PRECEDING
        ) AS prior_high_20,
        count(p.high) OVER (
            PARTITION BY t.symbol
            ORDER BY t.trade_date ASC
            ROWS BETWEEN 20 PRECEDING AND 1 PRECEDING
        ) AS prior_high_20_count,

        -- Historical values for SMA 14 AD
        sma_14_ad,
        lagInFrame(sma_14_ad, 5) OVER w AS sma_14_ad_lag_5
    
    FROM n8n_olap.fact_technical_indicators AS t FINAL
    INNER JOIN n8n_olap.fact_stock_prices AS p FINAL
        ON t.symbol = p.symbol AND t.trade_date = p.trade_date
    INNER JOIN sma_ad_data AS a
        ON t.symbol = a.symbol AND t.trade_date = a.trade_date
    WINDOW w AS (
        PARTITION BY t.symbol
        ORDER BY t.trade_date ASC
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    )
)
SELECT
    symbol,
    trade_date,

    -- SMA 20 Slopes
    (sma_20 - sma_20_lag_1) / 1.0 AS sma_20_slope_k1,
    (sma_20 - sma_20_lag_5) / 5.0 AS sma_20_slope_k5,
    (((sma_20 - sma_20_lag_1) / 1.0) / NULLIF(sma_20_lag_1, 0)) * 100.0 AS sma_20_slope_k1_pct,
    (((sma_20 - sma_20_lag_5) / 5.0) / NULLIF(sma_20_lag_5, 0)) * 100.0 AS sma_20_slope_k5_pct,

    -- SMA 50 Slopes
    (sma_50 - sma_50_lag_1) / 1.0 AS sma_50_slope_k1,
    (sma_50 - sma_50_lag_5) / 5.0 AS sma_50_slope_k5,
    (((sma_50 - sma_50_lag_1) / 1.0) / NULLIF(sma_50_lag_1, 0)) * 100.0 AS sma_50_slope_k1_pct,
    (((sma_50 - sma_50_lag_5) / 5.0) / NULLIF(sma_50_lag_5, 0)) * 100.0 AS sma_50_slope_k5_pct,

    -- SMA 100 Slopes
    (sma_100 - sma_100_lag_1) / 1.0 AS sma_100_slope_k1,
    (sma_100 - sma_100_lag_5) / 5.0 AS sma_100_slope_k5,

    -- Crossover Signal SMA 20/50
    CASE
        WHEN (delta_sma_20_50 > 0 AND delta_sma_20_50_lag_1 <= 0) THEN 1
        WHEN (delta_sma_20_50 < 0 AND delta_sma_20_50_lag_1 >= 0) THEN -1
        ELSE 0
    END AS signal_crossover_sma_20_50,

    -- Crossover Signal SMA 50/100
    CASE
        WHEN (delta_sma_50_100 > 0 AND delta_sma_50_100_lag_1 <= 0) THEN 1
        WHEN (delta_sma_50_100 < 0 AND delta_sma_50_100_lag_1 >= 0) THEN -1
        ELSE 0
    END AS signal_crossover_sma_50_100,

    -- Pivot Point Metrics for Next Session (t+1) calculated from Current Session (t)
    (high_price + low_price + close_price) / 3.0 AS pivot_point_plus_1,
    (2.0 * ((high_price + low_price + close_price) / 3.0)) - high_price AS pivot_s1_plus_1,
    ((high_price + low_price + close_price) / 3.0) - (high_price - low_price) AS pivot_s2_plus_1,

    -- Normalized 20-session price range ratio
    (high_20 - low_20) / nullIf(close_price, 0) AS range_20,

    -- Close above the previous 20 sessions' highs
    CASE
        WHEN prior_high_20_count = 20 AND close_price > prior_high_20 THEN 1
        ELSE 0
    END AS is_new_high_20,

    -- SMA 14 A/D Slopes
    (sma_14_ad - sma_14_ad_lag_5) / 5.0 AS sma_14_ad_slope_k5

FROM base_data;