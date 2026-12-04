CREATE OR REPLACE VIEW n8n_olap.v_stock_phase_context AS
WITH rvol_data AS (
    SELECT
        p.symbol,
        p.trade_date,
        p.close AS close_price,
        lagInFrame(p.close, 1) OVER w AS close_lag_1,
        t.rvol
    FROM n8n_olap.fact_stock_prices AS p
    INNER JOIN n8n_olap.fact_technical_indicators AS t FINAL
        ON t.symbol = p.symbol
       AND t.trade_date = p.trade_date
    WINDOW w AS (
        PARTITION BY p.symbol
        ORDER BY p.trade_date ASC
    )
),
rolling_rvol AS (
    SELECT
        symbol,
        trade_date,
        close_price,
        close_lag_1,
        rvol,
        count() OVER w20 AS session_count_20,
        countIf(close_lag_1 IS NOT NULL AND close_price < close_lag_1)
            OVER w20 AS down_session_count_20,
        countIf(close_lag_1 IS NOT NULL AND close_price >= close_lag_1)
            OVER w20 AS non_down_session_count_20,
        avgIf(rvol, close_lag_1 IS NOT NULL AND close_price < close_lag_1)
            OVER w20 AS rvol_down_20,
        avgIf(rvol, close_lag_1 IS NOT NULL AND close_price >= close_lag_1)
            OVER w20 AS rvol_non_down_20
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
    r.close_price AS close_price,
    d.range_20 AS range_20,
    d.sma_20_slope_k5_pct AS sma_20_slope_k5_pct,
    d.sma_14_ad_slope_k5 AS sma_14_ad_slope_k5,
    --rvol,
    --rvol_down_20,
    --rvol_non_down_20,
    r.rvol_down_20 / nullIf(r.rvol_non_down_20, 0) AS rvol_contract
FROM rolling_rvol AS r
INNER JOIN n8n_olap.v_derived_metrics AS d
    ON d.symbol = r.symbol
   AND d.trade_date = r.trade_date
WHERE
    r.session_count_20 = 20
    AND r.down_session_count_20 > 0
    AND r.non_down_session_count_20 > 0;