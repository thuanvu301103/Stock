ALTER TABLE n8n_olap.fact_market_data
DELETE WHERE symbol = 'FPT'
  AND trade_date = toDate('2026-12-30')