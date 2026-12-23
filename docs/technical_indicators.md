## Simple Moving Average (SMA) 

### General Mathematical Formula

$$SMA_{n, t} = \frac{\sum_{i=0}^{n-1} P_{t-i}}{n} = \frac{P_t + P_{t-1} + P_{t-2} + \dots + P_{t-n+1}}{n}$$

**Where:**

* $n$: The calculation period (specifically $20$, $50$, or $100$ trading sessions).
* $t$: The current trading session being calculated.
* $P_t$: The closing price (Close Price) at session $t$.
* $P_{t-i}$: The closing price of $i$ sessions prior.

### Specific Formulas for Each Indicator

#### SMA 20 (Short-term Moving Average - 20 Periods)

Calculated as the arithmetic mean of the closing prices from the last 20 trading sessions.

$$SMA_{20, t} = \frac{P_t + P_{t-1} + P_{t-2} + \dots + P_{t-19}}{20}$$

> *Technical Constraint:* A minimum of **20 consecutive sessions** of historical data for a specific stock symbol is required to compute the first valid $SMA_{20}$ value.

#### SMA 50 (Medium-term Moving Average - 50 Periods)

Calculated as the arithmetic mean of the closing prices from the last 50 trading sessions.

$$SMA_{50, t} = \frac{P_t + P_{t-1} + P_{t-2} + \dots + P_{t-49}}{50}$$

> *Technical Constraint:* A minimum of **50 consecutive sessions** of historical data is required to compute the first valid $SMA_{50}$ value.

#### SMA 100 (Medium-to-Long-term Moving Average - 100 Periods)

Calculated as the arithmetic mean of the closing prices from the last 100 trading sessions.

$$SMA_{100, t} = \frac{P_t + P_{t-1} + P_{t-2} + \dots + P_{t-99}}{100}$$

> *Technical Constraint:* A minimum of **100 consecutive sessions** of historical data is required to compute the first valid $SMA_{100}$ value.

### Derived Metrics

Derived metrics are mathematical features and quantitative signals computed directly from the Simple Moving Average (SMA) values to measure momentum, direction, and state changes.

#### SMA Slope

Calculates the rate of change (steepness and direction) of the SMA over a lookback window of $k$ periods ($k \ge 1$).

$$\text{Slope}_{n, t, k} = \frac{SMA_{n, t} - SMA_{n, t-k}}{k}$$

Where:

* $SMA_{n, t}$: The SMA value of period $n$ at the current session $t$.
* $SMA_{n, t-k}$: The SMA value of period $n$ at $k$ sessions prior.
* $k$: The lookback interval used to determine slope (typically $k = 1$ or $k = 5$).

Directional Interpretation:

* $\text{Slope}_{n, t, k} > 0$: The SMA line is sloping upward (uptrend momentum).
* $\text{Slope}_{n, t, k} = 0$: The SMA line is flat (sideways market / neutral state).
* $\text{Slope}_{n, t, k} < 0$: The SMA line is sloping downward (downtrend momentum).

> *Technical Constraint:* Calculating $\text{Slope}_{n, t, k}$ requires a minimum of **$n + k$ consecutive sessions** of historical price data.

#### Dual SMA Crossover Signal

Identifies state changes and generates binary trading triggers when a short-term SMA ($n_{\text{short}}$) intersects a long-term SMA ($n_{\text{long}}$), where $n_{\text{short}} < n_{\text{long}}$ (e.g., $n_{\text{short}} = 20$, $n_{\text{long}} = 50$).

Define the differential value at session $t$:

$$\Delta SMA_t = SMA_{n_{\text{short}}, t} - SMA_{n_{\text{long}}, t}$$

The quantitative crossover signal $\text{Signal}_t \in \{-1, 0, 1\}$ is evaluated as:

$$\text{Signal}_t =  \begin{cases}  1 & \text{if } \Delta SMA_t > 0 \text{ and } \Delta SMA_{t-1} \le 0 \quad (\text{Golden Cross / Bullish Signal}) \\ -1 & \text{if } \Delta SMA_t < 0 \text{ and } \Delta SMA_{t-1} \ge 0 \quad (\text{Death Cross / Bearish Signal}) \\ 0 & \text{otherwise (No state change)} \end{cases}$$

> *Technical Constraint:* Determining a valid crossover event at session $t$ requires a minimum of **$n_{\text{long}} + 1$ consecutive sessions** of historical data.

---

## Exponential Moving Average (EMA)

The **Exponential Moving Average (EMA)** assigns greater weight to recent closing prices, making it more responsive to new price information than the Simple Moving Average (SMA). EMA is therefore commonly used to track short-term trend direction and dynamic support/resistance.

### General Mathematical Formula

For an EMA with period $n$:

$$\alpha_n = \frac{2}{n + 1}$$

$$EMA_{n, t} =
\alpha_n P_t +
(1 - \alpha_n) EMA_{n, t-1}$$

**Where:**

* $n$: The EMA period.
* $t$: The current trading session.
* $P_t$: The closing price at session $t$.
* $\alpha_n$: The smoothing factor, which increases as $n$ decreases.
* $EMA_{n, t-1}$: The EMA value at the previous session.

### Initialization

EMA is recursive and requires an initial seed. When the pipeline uses SMA-based initialization, the first EMA value is:

$$EMA_{n, n} = SMA_{n, n} = \frac{\sum_{i=0}^{n-1} P_{n-i}}{n}$$

Subsequent values use the recursive formula from session $n+1$ onward. The warm-up convention must be documented and used consistently across all EMA calculations.

An alternative implementation may initialize EMA with the first closing price. It is not directly comparable to an SMA-seeded EMA during the warm-up period, so the selected convention should not be changed without recalculating historical values.

### Standard EMA Periods

#### EMA 9 (Short-Term EMA)

$$\alpha_9 = \frac{2}{9 + 1} = 0.2$$

$$EMA_{9, t} = 0.2 P_t + 0.8 EMA_{9, t-1}$$

EMA 9 reacts quickly to short-term price changes and is commonly used for intraday trend and pullback analysis.

> *Technical Constraint:* With SMA-based initialization, a minimum of **9 consecutive closing prices** is required to compute the first valid $EMA_9$ value.

#### EMA 21 (Medium-Term EMA)

$$\alpha_{21} = \frac{2}{21 + 1} = \frac{2}{22}$$

$$EMA_{21, t} = \frac{2}{22}P_t + \frac{20}{22}EMA_{21, t-1}$$

EMA 21 is slower than EMA 9 and is used to identify the broader short-term trend and filter counter-trend entries.

> *Technical Constraint:* With SMA-based initialization, a minimum of **21 consecutive closing prices** is required to compute the first valid $EMA_{21}$ value.

### Derived Metrics

#### EMA Slope

The EMA slope measures the direction and rate of change over a lookback interval $k$:

$$\text{EMA Slope}_{n, t, k} =
\frac{EMA_{n, t} - EMA_{n, t-k}}{k}$$

Where $k \ge 1$; a 1-session or 5-session lookback is commonly used.

Interpretation:

* $\text{EMA Slope}_{n, t, k} > 0$: EMA is rising and supports bullish trend momentum.
* $\text{EMA Slope}_{n, t, k} = 0$: EMA is flat and indicates trend stabilization or a range.
* $\text{EMA Slope}_{n, t, k} < 0$: EMA is falling and supports bearish trend momentum.

> *Technical Constraint:* With SMA-based initialization, calculating $\text{EMA Slope}_{n, t, k}$ requires at least **$n + k$ consecutive sessions**.

#### Dual EMA Crossover Signal

For a short EMA ($n_{\text{short}}$) and a long EMA ($n_{\text{long}}$), where $n_{\text{short}} < n_{\text{long}}$, define:

$$\Delta EMA_t =
EMA_{n_{\text{short}}, t} -
EMA_{n_{\text{long}}, t}$$

The crossover signal $\text{EMA Signal}_t \in \{-1, 0, 1\}$ is:

$$\text{EMA Signal}_t =
\begin{cases}
1 &
\text{if } \Delta EMA_t > 0
\text{ and } \Delta EMA_{t-1} \le 0
\quad (\text{Bullish crossover}) \\
-1 &
\text{if } \Delta EMA_t < 0
\text{ and } \Delta EMA_{t-1} \ge 0
\quad (\text{Bearish crossover}) \\
0 &
\text{otherwise}
\end{cases}$$

The standard EMA 9/21 pair is commonly used for short-term trend changes:

* EMA 9 above EMA 21 indicates that short-term momentum is stronger than medium-term momentum.
* EMA 9 below EMA 21 indicates weaker short-term momentum relative to EMA 21.
* A bullish crossover is a potential entry or trend-confirmation signal, but it should be combined with price structure, VWAP, volume, and market regime.
* A bearish crossover is a potential exit or defensive signal and can generate false signals in sideways markets.

> *Technical Constraint:* With SMA-based initialization, determining a valid EMA 9/21 crossover at session $t$ requires at least **22 consecutive sessions** of historical closing prices.

---

## Relative Strength Index (RSI)

### General Mathematical Formula

$$RSI_{n, t} = 100 - \left( \frac{100}{1 + RS_{n, t}} \right)$$

$$RS_{n, t} = \frac{AG_{n, t}}{AL_{n, t}}$$

**Where:**

* $n$: The calculation period (typically 14 trading sessions).
* $t$: The current trading session being calculated.
* $RS_{n, t}$: The Relative Strength ratio at session $t$.
* $AG_{n, t}$: The Average Gain over $n$ sessions at time $t$.
* $AL_{n, t}$: The Average Loss over $n$ sessions at time $t$.

### Average Gain and Average Loss Calculations

The calculation method differs between the initial session and subsequent sessions due to the application of Wilder's Smoothing Technique.

#### 1. Initial Values ($t = n$)

For the first valid session at $t = n$:

$$AG_{n, n} = \frac{\sum_{i=0}^{n-1} \max(0, P_{n-i} - P_{n-i-1})}{n}$$

$$AL_{n, n} = \frac{\sum_{i=0}^{n-1} \max(0, P_{n-i-1} - P_{n-i})}{n}$$

#### 2. Subsequent Values ($t > n$)

For all sessions after $t = n$, using Wilder's smoothing method:

$$AG_{n, t} = \frac{AG_{n, t-1} \times (n - 1) + \text{Gain}_t}{n}$$

$$AL_{n, t} = \frac{AL_{n, t-1} \times (n - 1) + \text{Loss}_t}{n}$$

**Where:**

* $\text{Gain}_t = \max(0, P_t - P_{t-1})$
* $\text{Loss}_t = \max(0, P_{t-1} - P_t)$
* $P_t$: The closing price at session $t$.

### Specific Formulas for Each Indicator

#### RSI 14 (Standard Relative Strength Index - 14 Periods)

Calculated using a 14-session lookback window.

$$RSI_{14, t} = 100 - \left( \frac{100}{1 + \frac{AG_{14, t}}{AL_{14, t}}} \right)$$

> *Technical Constraint:* A minimum of **15 consecutive sessions** of historical closing prices (14 price change intervals) is required to compute the first valid $RSI_{14}$ value.

#### RSI 7 (Short-term Relative Strength Index - 7 Periods)

Calculated using a 7-session lookback window for higher sensitivity.

$$RSI_{7, t} = 100 - \left( \frac{100}{1 + \frac{AG_{7, t}}{AL_{7, t}}} \right)$$

> *Technical Constraint:* A minimum of **8 consecutive sessions** of historical closing prices (7 price change intervals) is required to compute the first valid $RSI_{7}$ value.

#### RSI 21 (Longer-term Relative Strength Index - 21 Periods)

Calculated using a 21-session lookback window for reduced noise.

$$RSI_{21, t} = 100 - \left( \frac{100}{1 + \frac{AG_{21, t}}{AL_{21, t}}} \right)$$

> *Technical Constraint:* A minimum of **22 consecutive sessions** of historical closing prices (21 price change intervals) is required to compute the first valid $RSI_{21}$ value.

## Log-Return Z-Score

The **log-return Z-score** measures how far the current session's log return is from the mean log return over a rolling window, in standard-deviation units. It helps identify returns that are unusually large or small relative to recent history.

### Log-Return

Given closing prices $C_t$ and $C_{t-1}$, the log return at session $t$ is:

$$r_t = \ln\left(\frac{C_t}{C_{t-1}}\right)$$

### Z-Score Formula

For a rolling window of $N$ log returns ending at session $t$:

$$Z_{r,t} = \frac{r_t - \mu_{r,N,t}}{\sigma_{r,N,t}}$$

Where:

* $r_t$: The current session's log return.
* $\mu_{r,N,t}$: The arithmetic mean of the log returns $\{r_{t-N+1}, \dots, r_t\}$.
* $\sigma_{r,N,t}$: The standard deviation of those same $N$ log returns. The implementation must use a consistent convention (sample or population standard deviation).
* $N$: The rolling-window size; $N = 20$ for the standard 20-session Z-score.

### Arithmetic Mean Calculation

$$\mu_{r,N,t} = \frac{1}{N}\sum_{i=0}^{N-1} r_{t-i}$$

### Standard Deviation Calculation

First calculate the squared deviations of each log return from the rolling mean. The standard deviation depends on whether the window is treated as a sample or as the entire population:

**Population standard deviation:**

$$\sigma_{r,N,t} = \sqrt{\frac{1}{N}\sum_{i=0}^{N-1}\left(r_{t-i} - \mu_{r,N,t}\right)^2}$$

**Sample standard deviation:**

$$s_{r,N,t} = \sqrt{\frac{1}{N-1}\sum_{i=0}^{N-1}\left(r_{t-i} - \mu_{r,N,t}\right)^2}$$

Use the same convention consistently when calculating the Z-score. The sample formula requires $N \ge 2$.

> *Technical Constraint:* Calculating the first valid $Z_{r,t}$ for $N = 20$ requires **21 consecutive closing prices**, which produce 20 log returns.

### Interpretation

* $Z_{r,t} = 0$: The current log return equals the rolling mean.
* $Z_{r,t} > 0$: The current log return is above the rolling mean.
* $Z_{r,t} < 0$: The current log return is below the rolling mean.
* A large absolute value $|Z_{r,t}|$ indicates a return far from its recent average; it is a statistical signal, not by itself a buy or sell recommendation.

If $\sigma_{r,N,t} = 0$, the Z-score formula is undefined and requires an explicit handling rule in the calculation pipeline.

## RVOL (Relative Volume)

**Relative Volume (RVOL)** measures how today's trading volume compares with the average trading volume over a selected lookback window. It normalizes absolute volume so that activity can be compared across stocks with different trading scales.

### General Mathematical Formula

$$RVOL_{n, t} = \frac{V_t}{SMAVolume_{n, t}}$$

**Where:**

* $V_t$: The trading volume of the current session $t$.
* $SMAVolume_{n, t}$: The arithmetic mean of trading volume over the last $n$ sessions.

$$SMAVolume_{n, t} = \frac{\sum_{i=0}^{n-1} V_{t-i}}{n}$$

### RVOL 20 (Standard Relative Volume)

Calculated using a 20-session volume average:

$$RVOL_{20, t} = \frac{V_t}{SMAVolume_{20, t}}$$

$$SMAVolume_{20, t} = \frac{V_t + V_{t-1} + V_{t-2} + \dots + V_{t-19}}{20}$$

If $SMAVolume_{20, t} = 0$, $RVOL_{20, t}$ is set to $0$ to avoid division by zero.

> *Technical Constraint:* A minimum of **20 consecutive sessions** of historical volume data is required to compute the first valid $RVOL_{20}$ value.

### Interpretation

* $RVOL = 1$: Current volume is equal to the 20-session average.
* $RVOL > 1$: Current volume is above the 20-session average.
* $RVOL > 2$: Current volume is more than twice the 20-session average and may indicate unusually strong participation.
* $RVOL < 1$: Current volume is below the 20-session average.
* $RVOL = 0$: No meaningful relative-volume value is available, or the rolling average volume is zero.

---

## VWAP (Volume Weighted Average Price)

**VWAP** is an intraday benchmark that shows the average traded price weighted by traded volume. It is commonly used to identify whether the market is trading above or below the day's representative price and to measure institutional participation.

### General Formula

For intraday observations $i$ within the same trading session:

$$VWAP_t = \frac{\sum_{i=1}^{t} P_i \times V_i}{\sum_{i=1}^{t} V_i}$$

**Where:**

* $P_i$: The traded or representative price for observation or bar $i$.
* $V_i$: The incremental volume traded during observation or bar $i$.
* $t$: The latest intraday observation or bar in the current trading session.

For a bar-based intraday calculation, the representative price is typically the typical price:

$$P_i = \frac{High_i + Low_i + Close_i}{3}$$

The result is normally reset at the start of every trading day and is not carried across sessions.

### Snapshot-Based VWAP

The `n8n_olap.fact_intraday_market_data` snapshot table currently provides `matched_price`, `volume`, `trade_date`, and `timestamp`. For snapshot data, VWAP should be calculated as:

$$VWAP_t =
\frac{\sum_{i=1}^{t} matched\_price_i \times \Delta Volume_i}
{\sum_{i=1}^{t} \Delta Volume_i}$$

Where:

$$\Delta Volume_i =
\begin{cases}
Volume_i & i = \text{first observation of the session} \\
Volume_i - Volume_{i-1} & i > \text{first observation of the session}
\end{cases}$$

Before applying this formula, the calculation pipeline must determine whether `volume` is incremental or cumulative. If `volume` is already cumulative for a bar, the bar volume must be calculated as $\Delta Volume_i$ before weighting the matched price. If volumes are unavailable or invalid, VWAP must be set to `NULL` rather than silently calculated as an ordinary average.

### Interpretation

* $Price > VWAP$: The market is trading above the session's volume-weighted average price; this is generally associated with bullish intraday control.
* $Price < VWAP$: The market is trading below VWAP; this is generally associated with bearish intraday control.
* Price holding above VWAP with expanding volume can confirm a long trend.
* Price holding below VWAP with expanding volume can confirm a short or defensive trend.
* VWAP is a session-anchored benchmark: it should be recalculated for each `trade_date` and should not be accumulated across multiple sessions.

> *Technical Constraint:* VWAP requires valid intraday timestamp ordering, a trading-session reset on `trade_date`, a representative price, and non-negative incremental volume. A minimum of one valid observation is sufficient to produce the initial VWAP value.

## Rolling Interquartile Range (Rolling IQR)

### General Mathematical Formula

$$IQR_{n, t} = Q_{3, n, t} - Q_{1, n, t}$$

**Where:**

* $n$: The calculation period (lookback window size, e.g., $n = 20$).
* $t$: The current trading session being calculated.
* $Q_{1, n, t}$: The 1st quartile ($25\text{th}$ percentile) of closing prices over $n$ sessions from $t-n+1$ to $t$.
* $Q_{3, n, t}$: The 3rd quartile ($75\text{th}$ percentile) of closing prices over $n$ sessions from $t-n+1$ to $t$.

### Quartile Calculation Methods

Given an ordered sample $P_{(1)} \le P_{(2)} \le \dots \le P_{(n)}$ derived from closing prices within the window $\{P_t, P_{t-1}, \dots, P_{t-n+1}\}$:

#### 1. First Quartile ($Q_1$)

The $25\text{th}$ percentile value dividing the lowest $25\%$ of the data:

$$Q_{1, n, t} = \text{Percentile}_{0.25}\left(\{P_{t-i}\}_{i=0}^{n-1}\right)$$

#### 2. Third Quartile ($Q_3$)

The $75\text{th}$ percentile value dividing the lowest $75\%$ of the data:

$$Q_{3, n, t} = \text{Percentile}_{0.75}\left(\{P_{t-i}\}_{i=0}^{n-1}\right)$$

### Specific Formulas for Standard Rolling Windows

#### Rolling IQR 20 (Standard Short-term Volatility - 20 Periods)

Calculated using a 20-session lookback window to measure dispersion and non-parametric volatility.

$$IQR_{20, t} = Q_{3, 20, t} - Q_{1, 20, t}$$

> *Technical Constraint:* A minimum of **20 consecutive sessions** of historical closing prices is required to compute the first valid $IQR_{20}$ value.

---

## Money Flow Indicators

### Money Flow Multiplier (MFM)

The **Money Flow Multiplier** measures the position of the closing price relative to the high-low range for a specific period. It serves as a normalized weighting factor bounded between $-1$ and $+1$ to quantify buying or selling pressure within that single period.

$$MFM = \frac{(Close - Low) - (High - Close)}{High - Low}$$

>* **$Close$**: Closing price of the period.
>* **$Low$**: Lowest price of the period.
>* **$High$**: Highest price of the period.

*(Note: If $High = Low$, $MFM$ is set to $0$ to avoid division by zero).*

Interpretation

* **$MFM > 0$**: The closing price is in the upper half of the period's range, indicating buying pressure (accumulation). A value of $+1$ occurs when $Close = High$.
* **$MFM < 0$**: The closing price is in the lower half of the period's range, indicating selling pressure (distribution). A value of $-1$ occurs when $Close = Low$.
* **$MFM = 0$**: The closing price is at the exact midpoint of the high-low range.

### Money Flow Volume (MFV)

**Money Flow Volume** quantifies the amount of volume flowing into or out of a security during a single period by weighting the period's trading volume with the Money Flow Multiplier.

$$MFV = MFM \times Volume$$

>* **$Volume$**: Total trading volume for the period.

Interpretation

* **$MFV > 0$**: Positive money flow for the period; the magnitude depends on both the closing price position and total volume.
* **$MFV < 0$**: Negative money flow for the period.

### Accumulation/Distribution Line (A/D Line)

The **Accumulation/Distribution Line** is a cumulative indicator that aggregates Money Flow Volume over time. Its primary purpose is to confirm price trends and identify potential reversals through divergences between price action and money flow.

$$A/D_t = A/D_{t-1} + MFV_t$$

>* **$A/D_t$**: Current period's Accumulation/Distribution Line value.
>* **$A/D_{t-1}$**: Previous period's Accumulation/Distribution Line value.
>* **$MFV_t$**: Current period's Money Flow Volume.

>*(Note: Because the A/D Line is cumulative, its absolute numerical value is arbitrary; analysts focus on its direction, slope, and trajectory).*

Interpretation

* **Trend Confirmation:**
    * An uptrend in price accompanied by a rising A/D Line confirms buying pressure.
    * A downtrend in price accompanied by a falling A/D Line confirms selling pressure.

* **Bullish Divergence:** Price reaches lower lows while the A/D Line forms higher lows, indicating weakening selling pressure and potential upward reversal.
* **Bearish Divergence:** Price reaches higher highs while the A/D Line forms lower highs, indicating weakening buying pressure and potential downward reversal.