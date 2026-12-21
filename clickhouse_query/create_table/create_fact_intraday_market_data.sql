CREATE TABLE IF NOT EXISTS n8n_olap.fact_intraday_market_data (
    symbol LowCardinality(String),
    trade_date Date,
    timestamp DateTime DEFAULT now(),
    open Float32,
    high Float32,
    low Float32,
    matched_price Float32,
    volume UInt64,
    trading_value Float64,
)
ENGINE = ReplacingMergeTree(timestamp)
PARTITION BY toYYYYMM(trade_date)
ORDER BY (symbol, trade_date);
