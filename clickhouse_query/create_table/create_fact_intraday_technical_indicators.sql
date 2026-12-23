CREATE TABLE IF NOT EXISTS n8n_olap.fact_intraday_technical_indicators (
    symbol LowCardinality(String),
    trade_date Date,
    timestamp DateTime,
    vwap Nullable(Float32),
    ema_9 Nullable(Float32),
    ema_21 Nullable(Float32),
    rsi_7 Nullable(Float32),
    rsi_14 Nullable(Float32),
    rsi_21 Nullable(Float32),
    updated_at DateTime DEFAULT now()
)
ENGINE = ReplacingMergeTree(updated_at)
PARTITION BY toYYYYMM(trade_date)
ORDER BY (symbol, trade_date, timestamp);
