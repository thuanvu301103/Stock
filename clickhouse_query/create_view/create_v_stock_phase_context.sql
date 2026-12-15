CREATE OR REPLACE VIEW n8n_olap.v_stock_phase_context AS
WITH rvol_data AS (
    SELECT
        p.symbol,
        p.trade_date,
        p.close AS close_price,
        lagInFrame(p.close, 1) OVER w AS close_lag_1,
        t.rvol,
        t.z_score,
        t.mfm,
        t.ad,
        lagInFrame(t.ad, 20) OVER w AS ad_lag_20,
        count() OVER w21 AS session_count_21
    FROM n8n_olap.fact_stock_prices AS p
    INNER JOIN n8n_olap.fact_technical_indicators AS t FINAL
        ON t.symbol = p.symbol
       AND t.trade_date = p.trade_date
    WINDOW w AS (
        PARTITION BY p.symbol
        ORDER BY p.trade_date ASC
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ),
    w21 AS (
        PARTITION BY p.symbol
        ORDER BY p.trade_date ASC
        ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
    )
),
rolling_rvol AS (
    SELECT
        symbol,
        trade_date,
        close_price,
        close_lag_1,
        rvol,
        z_score,
        mfm,
        ad,
        if(session_count_21 = 21, (ad - ad_lag_20) / 20.0, NULL) AS ad_slope_20,
        count() OVER w20 AS session_count_20,
        countIf(close_lag_1 IS NOT NULL AND close_price < close_lag_1)
            OVER w20 AS down_session_count_20,
        countIf(close_lag_1 IS NOT NULL AND close_price >= close_lag_1)
            OVER w20 AS non_down_session_count_20,
        avgIf(rvol, close_lag_1 IS NOT NULL AND close_price < close_lag_1)
            OVER w20 AS rvol_down_20,
        avgIf(rvol, close_lag_1 IS NOT NULL AND close_price >= close_lag_1)
            OVER w20 AS rvol_non_down_20,
        countIf(mfm < -0.5 AND rvol > 1.3)
            OVER w20 AS mfm_rvol_condition_sessions_20
    FROM rvol_data
    WINDOW w20 AS (
        PARTITION BY symbol
        ORDER BY trade_date ASC
        ROWS BETWEEN 19 PRECEDING AND CURRENT ROW
    )
)
SELECT
    r.symbol AS symbol,
    r.trade_date AS trade_date,
    r.close_price AS close,
    t.sma_20 AS sma_20,
    t.sma_50 AS sma_50,
    d.range_20 AS range_20,
    d.sma_20_slope_k5_pct AS sma_20_slope_k5_pct,
    d.sma_14_ad_slope_k5 AS sma_14_ad_slope_k5,
    r.ad_slope_20 AS ad_slope_20,
    r.mfm_rvol_condition_sessions_20 / nullIf(r.session_count_20, 0) AS mfm_rvol_condition_ratio_20,
    r.close_price < r.close_lag_1 AND r.rvol > 1.2 AS is_high_rvol_down_session,
    d.is_new_high_20 AS is_new_high_20,
    r.rvol AS rvol,
    r.z_score AS z_score,
    --rvol_down_20,
    --rvol_non_down_20,
    r.rvol_down_20 / nullIf(r.rvol_non_down_20, 0) AS rvol_contract
FROM rolling_rvol AS r
INNER JOIN n8n_olap.v_derived_metrics AS d
    ON d.symbol = r.symbol
   AND d.trade_date = r.trade_date
INNER JOIN n8n_olap.fact_technical_indicators AS t FINAL
    ON d.symbol = t.symbol
    AND d.trade_date = t.trade_date
WHERE
    r.session_count_20 = 20
    AND r.down_session_count_20 > 0;