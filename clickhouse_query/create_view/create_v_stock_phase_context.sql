CREATE OR REPLACE VIEW n8n_olap.v_stock_phase_context AS
WITH rvol_data AS (
    SELECT
        p.symbol,
        p.trade_date,
        p.close AS close_price,
        lagInFrame(p.close, 1) OVER w AS close_lag_1,
        t.rvol
    FROM n8n_olap.fact_stock_prices AS p
    INNER JOIN n8n_olap.fact_technical_indicators FINAL AS t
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
    symbol,
    trade_date,
    close_price,
    rvol,
    rvol_down_20,
    rvol_non_down_20,
    rvol_down_20 / nullIf(rvol_non_down_20, 0) AS rvol_contract
FROM rolling_rvol
WHERE
    session_count_20 = 20
    AND down_session_count_20 > 0
    AND non_down_session_count_20 > 0;