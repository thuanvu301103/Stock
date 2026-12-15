CREATE TABLE IF NOT EXISTS n8n_olap.fact_stock_phase_histories (
    symbol String,
    time Date,
    code LowCardinality(String),
    state LowCardinality(String),
    description String,
    conditions String,
    updated_at DateTime DEFAULT now()
)
ENGINE = ReplacingMergeTree(updated_at)
PARTITION BY toYYYYMM(time)
ORDER BY (symbol, time);