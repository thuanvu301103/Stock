CREATE OR REPLACE VIEW n8n_olap.v_pivot_points AS
WITH source_data AS (
    SELECT
        symbol,
        trade_date,
        high,
        low,
        close
    FROM n8n_olap.fact_stock_prices FINAL
),
calculated_levels AS (
    SELECT
        symbol,
        trade_date,
        high,
        low,
        close,
        (high + low + close) / 3.0 AS pivot_point,
        high - low AS trading_range
    FROM source_data
)
SELECT
    symbol,
    trade_date,
    high,
    low,
    close,
    pivot_point,
    (2.0 * pivot_point) - high AS pivot_s1,
    pivot_point - trading_range AS pivot_s2,
    (2.0 * pivot_point) - low AS pivot_r1,
    pivot_point + trading_range AS pivot_r2,
    trading_range
FROM calculated_levels;