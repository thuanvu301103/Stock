CREATE TABLE IF NOT EXISTS n8n_olap.fact_intraday_market_data (
    symbol LowCardinality(String),
    trade_date Date,
    timestamp DateTime,
    open Float32,
    high Float32,
    low Float32,
    matched_price Float32,
    --- Cumulative Volume
    volume UInt64,
    --- Cumulative Trading value
    trading_value Float64,
    updated_at DateTime DEFAULT now()
)
ENGINE = ReplacingMergeTree(updated_at)
PARTITION BY toYYYYMM(trade_date)
ORDER BY (symbol, trade_date, timestamp);
