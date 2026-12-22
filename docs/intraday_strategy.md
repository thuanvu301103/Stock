## Part 1: Essential Indicators for an Intraday Strategy

## Implementation in This Repository

Intraday market snapshots are collected by `n8n_workflows/Stock___Mine_intraday_Market_Data_SSI_json.json`. The webhook or workflow-trigger entry point reads the SSI `marketData.data` array, converts price fields to the project's price unit, adds the current `trade_date` and `timestamp`, and inserts rows into `n8n_olap.fact_intraday_market_data`.

The data fields currently available are `symbol`, `trade_date`, `timestamp`, `open`, `high`, `low`, `matched_price`, `volume`, and `trading_value`. The source payload is not transformed into fixed 15-minute bars and the workflow does not calculate VWAP, EMA, RSI, ATR, or Pivot levels. Those indicators are strategy concepts until corresponding calculations are implemented over this snapshot table.

The full intraday workflow is `n8n_workflows/Stock___SSI_intraday_full_workflow.json` (the export must not be confused with the older misspelled filename). It schedules SSI snapshot collection, technical/stock-phase processing, and related analysis through n8n sub-workflows. Use the active schedules and workflow IDs in the exported JSON as the operational source of truth.

In intraday trading, using too many indicators simultaneously causes signal noise and conflicting information. An effective system typically requires **3 to 4 indicators from distinct functional groups** that complement each other: reference price levels, trend direction, momentum, and volume/volatility.

### 1. Value Areas and Support/Resistance (Price Levels)

* **VWAP (Volume Weighted Average Price):** The standard intraday benchmark. VWAP shows the average price at which institutional capital has traded during the session.
* *Application:* Price above VWAP favors long positions; price below VWAP favors short positions or staying cautious. VWAP also acts as a strong dynamic support and resistance line.


* **Pivot Points & Intraday Support/Resistance:** Levels such as Pivot (P), S1, S2, R1, and R2 calculated from the previous session's data (High, Low, Close) pre-define potential zones for limit orders or take-profit targets. You can combine these with the Previous Day High/Low and the Opening Range (the first 15–30 minutes of the session).

### 2. Short-Term Trend Direction (Trend)

* **EMA (Exponential Moving Average):** Intraday trading favors EMA over SMA because it reacts faster to recent price changes.
* *Common Parameters:* **EMA 9** and **EMA 21** (or EMA 20) on the 5-minute or 15-minute timeframe.
* *Application:* Identifies the slope of the trend and highlights entry points during price pullbacks to these lines.



### 3. Momentum Measurement (Momentum)

* **RSI (Relative Strength Index):** Identifies short-term overbought/oversold conditions and is particularly useful for spotting **divergence** at key support/resistance levels (such as R1/S1 or VWAP).
* **MACD (Moving Average Convergence Divergence):** Confirms trend strength and short-term reversal crossovers when paired with lower timeframes.

### 4. Capital Flow and Volatility Confirmation (Volume & Volatility)

* **Volume:** A breakout from the Opening Range, Pivot Point, or VWAP is only reliable when accompanied by a volume spike relative to the average of preceding candles.
* **ATR (Average True Range):** Measures the average price fluctuation range over a specified period. It is critical for setting realistic Take Profit and Stop Loss levels to avoid getting stopped out by natural intraday noise.

### Minimalist 3-Layer Setup

1. **Price Zones:** `Pivot Points (P, S1, S2)` + `VWAP`.
2. **Direction & Entry:** `EMA 9/21` (or Price Action structure).
3. **Signal Confirmation:** `Volume` + `RSI` (period 14 or 9).

*Market Note:* In the Vietnamese equity market (where price limits and T+2.5 settlement rules differ from derivatives or crypto), **ATR** and **VWAP** are especially effective for evaluating capital flow strength during the afternoon session (from 13:30 onward) when T+2.5 profit-taking pressure emerges.

---

## Part 2: Strategy Adjustment Framework

Once the 4 indicator groups (`VWAP`, `Pivot Points`, `EMA 9/21`, `RSI`/`Volume`, `ATR`) are established, intraday adjustments follow two principles: **only retain signals aligned with the current market regime** and **manage positions according to actual price structure**.

### 1. Adjusting to the Market Regime

Do not apply the same entry/exit rules to both trending and range-bound sessions.

| Market Regime | Indicator Signals | Strategic Adjustment |
| --- | --- | --- |
| **Trending** | Price holds firmly above/below `VWAP`; `EMA 9` separates from `EMA 21` with a clear slope; `Volume` expands in the trend direction. | **Stop counter-trend trading.** Do not short or take profits prematurely just because `RSI` enters overbought territory (>70). Switch to **trend-following pullbacks**: wait for price to retrace to `EMA 9`, `EMA 21`, or `VWAP` to add to or open positions. |
| **Range-bound / Sideway** | Price crosses above/below `VWAP` repeatedly; `EMA 9` and `EMA 21` intertwine horizontally; `Volume` declines. | **Disable EMA crossover signals** to avoid whipsaws. Switch to **mean reversion**: prioritize placing limit buy orders at `Pivot S1/S2` when `RSI` is oversold (<30), and sell orders at `Pivot` or `R1`. |
| **High Volatility** | Candle ranges expand sharply; `ATR` spikes above the 10–14 session average. | **Reduce position sizing** (e.g., scale down below 15% of available cash per order) and widen the gap between limit buy orders (e.g., skip `S1`, place only at `S2`) to avoid filling too early while downward momentum persists. |

### 2. Dynamic Rebalancing for Limit Orders & Take-Profit Targets

For a strategy operating **without stop-loss orders**, using **Dollar-Cost Averaging (DCA)** at `Pivot S1/S2` zones, and setting fixed sell orders at **≥ +2%** profit:

* **Strong Uptrend:** If price breaks above `R1` on high volume and holds above `VWAP`, a fixed +2% target may exit too early. Split the sell order into two tranches: take profit on 50% at +2% to lock in returns, and trail the remaining 50% along `EMA 9` (exiting only when a candle closes below `EMA 9`).
* **Downtrend / Gap Down:** If price breaks below `Pivot S1` with a spike in selling `Volume` and a steeply declining `RSI`, **do not buy immediately at `S1`**. Lower the entry target to `S2` or wait for a **bullish `RSI` divergence** (price makes a lower low while `RSI` makes a higher low) combined with a reversal candle showing strong volume absorption.
* **Cash Allocation Adjustment:** If a buy order fills at `S1` but price fails to reach +2% and continues downward, only execute the next DCA tranche at `S2` when the price is at least **1 × `ATR`** (daily or 15-minute timeframe) below the previous entry price. This ensures the average cost basis is lowered sufficiently.

### 3. Backtesting and Parameter Tuning

When integrating these indicators into an automated system or running historical backtests, tune them sequentially:

1. **Multi-Timeframe Filtering:** The 5-minute timeframe offers fast signals but generates false noise. The **15-minute timeframe** provides higher reliability for spot equities. Use the 15-minute chart to determine the `EMA`/`VWAP` trend, and the 5-minute chart solely to time order execution around `Pivot S1/S2`.
2. **Stock-Specific Parameter Optimization:** For high-liquidity, low-volatility stocks, default parameters (`EMA 9/21`, `RSI 14`) perform stably. For high-beta, fast-moving stocks, shorten `RSI` to period **9** to react promptly to short-term reversals.
3. **Time-of-Day Performance Analysis:** In the Vietnamese stock market, capital flow differs between the morning session (09:15–11:30) and the afternoon session (after 13:30, when T+2.5 shares become available for trading). Track win rates separately for both sessions to calibrate `Volume` and `RSI` thresholds accordingly.