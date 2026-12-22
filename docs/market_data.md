# Market Data Definitions

* **Open Price (Open):** The price at which a security begins trading when the exchange opens for the day.
* **High Price (High):** The highest price at which a security trades during a specific trading period.
* **Low Price (Low):** The lowest price at which a security trades during a specific trading period.
* **Close Price (Close):** The final price at which a security trades during a specific trading period, serving as the primary benchmark for historical analysis.
* **Volume:** The total number of shares or contracts traded for a security during a specific time frame, indicating market liquidity and activity level.

## Intraday SSI Snapshot Fields

The intraday ingestion workflow `n8n_workflows/Stock___Mine_intraday_Market_Data_SSI_json.json` reads SSI market-snapshot records and inserts them into `n8n_olap.fact_intraday_market_data`.

* **symbol:** Stock ticker reported by SSI.
* **trade_date:** Current execution date, formatted as `YYYY-MM-DD`.
* **timestamp:** Snapshot ingestion time, formatted as `YYYY-MM-DD HH:mm:ss`; it is also the `ReplacingMergeTree` version for the table.
* **open:** SSI `openPrice` converted from its source unit by dividing by `1000`.
* **high:** SSI `highest` converted from its source unit by dividing by `1000`.
* **low:** SSI `lowest` converted from its source unit by dividing by `1000`.
* **matched_price:** SSI `matchedPrice` converted from its source unit by dividing by `1000`.
* **volume:** Number of shares traded, converted from SSI `nmTotalTradedQty` to an integer.
* **trading_value:** Trading value in million currency units, converted from SSI `nmTotalTradedValue` by dividing by `1,000,000`.

The table is partitioned by month and ordered by `(symbol, trade_date)`. The `timestamp` column provides the replacement version used by `ReplacingMergeTree`, so deduplication/retention behavior should be verified when repeated snapshots are merged. This dataset represents timestamped SSI snapshots; the current ingestion workflow does not aggregate or enforce fixed 15-minute bars.
