CREATE OR REPLACE VIEW n8n_olap.v_pilot_buy_stock AS
SELECT
    symbol AS stock_key,
    trade_date AS date_key,
    stock_phase_code,
    sma_20_slope_k1,
    sma_20_slope_k5,
    sma_50_slope_k1,
    sma_50_slope_k5,
    signal_crossover_sma_20_50,
    signal_crossover_sma_50_100,
    expected_return_t2_n20,
    volatility_t2_n20,
    rsi_7,
    rsi_14,
    signal_volume_outlier,
    days_since_volume_outlier
FROM n8n_olap.v_analytics_master_consolidated
WHERE
    volume >= 50000
    AND sma_20_slope_k5 >= 0
    AND rsi_7 BETWEEN 30 AND 90
    AND close >= 15
    AND stock_phase_code IN ('PHASE_1', 'PHASE_2', 'PARTIAL_PHASE_1', 'PARTIAL_PHASE_2')
ORDER BY
    expected_return_t2_n20 DESC,
    stock_key ASC,
    date_key ASC,
    sma_20_slope_k1 ASC,
    sma_20_slope_k5 ASC,
    sma_50_slope_k1 ASC,
    sma_50_slope_k5 ASC,
    signal_crossover_sma_20_50 ASC,
    signal_crossover_sma_50_100 ASC,
    volatility_t2_n20 ASC,
    rsi_7 ASC,
    rsi_14 ASC,
    signal_volume_outlier ASC,
    days_since_volume_outlier ASC;
