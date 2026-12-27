## Part 1: Essential Indicators for an Intraday Strategy

## Implementation in This Repository

Intraday market snapshots are collected by `n8n_workflows/Stock___Mine_intraday_Market_Data_SSI_json.json`. The webhook or workflow-trigger entry point reads the SSI `marketData.data` array, converts price fields to the project's price unit, adds the current `trade_date` and `timestamp`, and inserts rows into `n8n_olap.fact_intraday_market_data`.

The data fields currently available are `symbol`, `trade_date`, `timestamp`, `open`, `high`, `low`, `matched_price`, `volume`, and `trading_value`. The source payload is not transformed into fixed 15-minute bars and the workflow does not calculate VWAP, EMA, RSI, ATR, or Pivot levels. Those indicators are strategy concepts until corresponding calculations are implemented over this snapshot table.

The full intraday workflow is `n8n_workflows/Stock___SSI_intraday_full_workflow.json`. It schedules SSI snapshot collection, technical/stock-phase processing, and related analysis through n8n sub-workflows. Use the active schedules and workflow IDs in the exported JSON as the operational source of truth.

In intraday trading, using too many indicators simultaneously causes signal noise and conflicting information. An effective system typically requires **3 to 4 indicators from distinct functional groups** that complement each other: reference price levels, trend direction, momentum, and volume/volatility.

### 1. Value Areas and Support/Resistance (Price Levels)

* **VWAP (Volume Weighted Average Price):** The standard intraday benchmark. VWAP shows the average price at which institutional capital has traded during the session.
> *Application:* Price above VWAP favors long positions; price below VWAP favors short positions or staying cautious. VWAP also acts as a strong dynamic support and resistance line.


* **Pivot Points & Intraday Support/Resistance:** Levels such as Pivot (P), S1, S2, R1, and R2 calculated from the previous session's data (High, Low, Close) pre-define potential zones for limit orders or take-profit targets. You can combine these with the Previous Day High/Low and the Opening Range (the first 15–30 minutes of the session).

### 2. Short-Term Trend Direction (Trend)

* **EMA (Exponential Moving Average):** Intraday trading favors EMA over SMA because it reacts faster to recent price changes.
> *Application:* Identifies the slope of the trend and highlights entry points during price pullbacks to these lines.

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

### Buy Adjust Strategy

| Step / Condition | Input / Guardrail Criteria | Target Price Calculation (`P_target`) | Order Action | Payload / Output Behavior |
| --- | --- | --- | --- | --- |
| Missing input | `order` is null or `row` is null | N/A | `SKIP` | Emit `reason: "MISSING_ORDER_OR_INDICATOR_DATA"`, `modifyOrderRequest: null` |
| Symbol mismatch | `order.symbol` != `row.stock_key` | N/A | `SKIP` | Emit `reason: "SYMBOL_MISMATCH"`, `orderSymbol`, `indicatorSymbol`, `modifyOrderRequest: null` |
| Non-modifiable order | `side` != `"B"`, `remainingQty` <= 0, or `orderStatus` in `{"FL", "CA"}` | N/A | `SKIP` | Emit `reason: "ORDER_NOT_MODIFIABLE"`, `remainingQty`, `modifyOrderRequest: null` |
| Unit, Pivot & RSI resolution | Normalize `intraday_*` and Pivot columns (`pivot_s2`, `pivot_s1`, `pivot_point`, `pivot_r1`, `pivot_r2`, with fallback to `s2/s1/prev_close/r1/r2`) to VND if scaled; use `intraday_rsi_7` if non-null else `rsi_7` (fallback `50`) | Derived from normalized anchors | Prerequisite step | Populate `matchedVnd`, `vwapVnd`, `ema9Vnd`, `effectiveRsi`, `pivotS2Vnd`, `pivotS1Vnd`, `pivotPointVnd`, `pivotR1Vnd`, `pivotR2Vnd`, sorted `pivotLevels`, `pivotSourceTradeDate` |
| Overbought Pivot pullback | `side == "B"`, modifiable, `effectiveRsi >= 75` | `min(currentPrice, vwapVnd ?? pivotR1Vnd ?? pivotPointVnd ?? referencePrice)`; if `pivotR2Vnd != null` and `referencePrice >= pivotR2Vnd`, cap with `min(targetPrice, pivotR1Vnd ?? anchor)` | `MODIFY_PRICE` | Set `reason: "RSI_OVERBOUGHT_PIVOT_PULLBACK"` |
| Oversold Pivot S2 bid | `side == "B"`, modifiable, `effectiveRsi <= 30` | `(pivotS2Vnd ?? pivotS1Vnd ?? lowVnd ?? referencePrice) * (1 - 0.005)` | `MODIFY_PRICE` | Set `reason: "RSI_OVERSOLD_PIVOT_S2_BID"` |
| Intraday momentum Pivot anchor | `vwapVnd`, `ema9Vnd` non-null; `referencePrice >= vwapVnd` and `ema9Vnd >= vwapVnd` | `min(referencePrice, max(vwapVnd, ema9Vnd, pivotPointVnd ?? 0))`; if `pivotR1Vnd != null` and `referencePrice >= pivotR1Vnd`, cap at `pivotR1Vnd` | `MODIFY_PRICE` | Set `reason: "INTRADAY_MOMENTUM_PIVOT_ANCHOR"` |
| Pivot / VWAP reversion anchor | At least one of `vwapVnd`, `pivotPointVnd`, `pivotS1Vnd` non-null (none of the above branches matched) | `min(referencePrice, min(vwapVnd, pivotPointVnd))` when both exist, else `min(referencePrice, vwapVnd ?? pivotS1Vnd ?? pivotPointVnd)` | `MODIFY_PRICE` | Set `reason: "PIVOT_VWAP_REVERSION_ANCHOR"` |
| No rule match | No indicator or Pivot anchor available | `currentPrice` | `HOLD` | Set `reason: "NO_ADJUSTMENT_NEEDED"`, `modifyOrderRequest: null` |
| Tick & delta guard | `newPrice = roundHoseTick(P_target)`; check `newPrice == currentPrice` or `abs(newPrice - currentPrice) / currentPrice < 0.0015` | Tick-rounded VND price | `HOLD` (if below threshold) | Downgrade `MODIFY_PRICE` to `HOLD` with `reason: "BELOW_MIN_CHANGE_THRESHOLD"` |
| Emit modification payload | `action == "MODIFY_PRICE"` after tick and delta checks | `newPrice` | `MODIFY_PRICE` | Build `modifyOrderRequest` with `orderId`, `clientRequestId`, `symbol`, `side`, `orderType`, `quantity: String(remainingQty)`, `price: String(newPrice)`, `reason` |

### Sell Adjust Strategy

| Step / Condition | Input / Guardrail Criteria | Target Price Calculation (`P_target`) | Order Action | Payload / Output Behavior |
| --- | --- | --- | --- | --- |
| Context extraction | Parse `equity`, `data`, and open `orders` (`side == "S"`, `remainingQty > 0`, status not in `{"FL", "CA", "RE", "RJ", "EX"}`) | N/A | Prerequisite step | Populate `equityMap`, `indicatorMap`, `openSellOrdersMap` |
| Non-sellable holding | `sellableQuantity <= 0` or `costPrice <= 0` | N/A | Skip | Omit holding from output |
| Unit, market, Pivot & RSI resolution | Normalize `intraday_*` and Pivot columns (`pivot_s2`, `pivot_s1`, `pivot_point`, `pivot_r1`, `pivot_r2`, with fallback to `s2/s1/prev_close/r1/r2`) to VND if scaled; `currentMarketVnd = matched ?? vwap ?? high ?? ema_9`; `effectiveRsi = intraday_rsi_7 ?? rsi_7 ?? 50`; `floorProfitPrice = roundHoseTick(costPrice * 1.025, "ceil")` | Derived from normalized anchors | Prerequisite step | Populate `currentMarketVnd`, `currentProfitRatio`, `effectiveRsi`, `floorProfitPrice`, `pivotS2Vnd`, `pivotS1Vnd`, `pivotPointVnd`, `pivotR1Vnd`, `pivotR2Vnd`, sorted `pivotLevels`, `pivotSourceTradeDate` |
| Overbought Pivot exit | `effectiveRsi >= 70` | `max(max(floorProfitPrice, pivotR2Vnd ?? 0, pivotR1Vnd ?? 0, highVnd ?? 0, vwapVnd ?? 0, referencePrice) * 1.005, highestValidResistance ?? floorProfitPrice)` | Candidate sell price | Set `reason: "RSI_OVERBOUGHT_PIVOT_EXIT"` |
| Momentum Pivot R1 exit | `effectiveRsi >= 62` and `referencePrice >= floorProfitPrice` | `max(floorProfitPrice, resistanceTarget, referencePrice, vwapVnd ?? 0, ema9Vnd ?? 0, expectedReturnPrice)` where `resistanceTarget = pivotR1Vnd` if `>= floorProfitPrice` else `floorProfitPrice` | Candidate sell price | Set `reason: "MOMENTUM_PIVOT_R1_EXIT"` |
| Pivot / VWAP market exit | `referencePrice >= floorProfitPrice` (none of the above matched) | `max(floorProfitPrice, pivotAnchor, vwapVnd ?? referencePrice, referencePrice)` where `pivotAnchor = highestValidResistance ?? (pivotPointVnd >= floorProfitPrice ? pivotPointVnd : floorProfitPrice)` | Candidate sell price | Set `reason: "PIVOT_VWAP_MARKET_EXIT"` |
| Wait at minimum profit floor | `referencePrice < floorProfitPrice` or missing intraday indicator | `max(floorProfitPrice, futureAnchor)` where `futureAnchor = min(expectedReturnPrice, pivotR1Vnd)` if `pivotR1Vnd >= floorProfitPrice` else `expectedReturnPrice` (or `floorProfitPrice` if no indicator) | Candidate sell price | Set `reason: "WAIT_AT_MIN_PROFIT_FLOOR"` or `"FLOOR_PROFIT_NO_INDICATOR"` |
| Tick rounding | Apply HOSE tick-size rounding (`roundHoseTick(max(floorProfitPrice, candidate), "nearest")`) | Tick-rounded VND price | Prerequisite step | Compute `targetPrice` and `targetProfitRatio` |
| New sell order profit guard | No existing open sell order; `currentMarketVnd == null` or `currentProfitRatio <= 0.025` or `sellableQty - sellingQty <= 0` | N/A | Skip | Omit holding from output |
| Emit create sell order | No existing open sell order; `currentProfitRatio > 0.025` and `orderQty > 0` | `targetPrice` | `CREATE_SELL_ORDER` | Build `createOrderRequest` with `accountNo`, `symbol`, `side: "S"`, `orderType: "LO"`, `quantity: String(orderQty)`, `price: String(targetPrice)`, `reason`; `modifyOrderRequest: null` |
| Modify open sell order | Existing open sell order; `targetPrice != currentOrderPrice`, `abs(targetPrice - currentOrderPrice) / currentOrderPrice >= 0.0015`, and `targetPrice >= floorProfitPrice` | `targetPrice` | `MODIFY_SELL_ORDER` | Build `modifyOrderRequest` with `orderId`, `clientRequestId`, `symbol`, `side: "S"`, `orderType`, `quantity: String(existingOrder.remainingQty)`, `price: String(targetPrice)`, `reason`; `createOrderRequest: null` |
| Hold open sell order | Existing open sell order does not meet modify threshold or floor criteria | `currentOrderPrice` | `HOLD_SELL_ORDER` | Set `reason: "BELOW_MIN_CHANGE_OR_ALREADY_OPTIMAL"`, `createOrderRequest: null`, `modifyOrderRequest: null` |