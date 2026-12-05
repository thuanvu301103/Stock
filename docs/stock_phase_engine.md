## Term

- **Pullback Session**: is a trading day in which the price temporarily retreats or moves downward against the prevailing upward trend or within a consolidation range
    $$Close_t < Close_{t-1}$$

- **High Breakout Session**: a trading session in which an asset's price closes (or trades) above a recent highest price level (resistance or range high), signaling upward momentum and potential trend continuation or a shift into a markup phase
    $$C_t > \max(H_{t-20 \dots t-1})$$

## Rules

### 1. PHASE_1 - Accumulation

Price consolidates sideways within a tight range following a downtrend, while rising A/D Line slope or bullish divergence signals institutional buying

#### Classify rule

* Price & Trend Conditions:
    * Occurs after Phase 4
    * $abs(Slope_{SMA_{20}}) <= 0.015$ (as percentage)
    * $Range_{20} < 0.12$

* Money Flow & Volume Conditions:
    * $Slope_{AD,5} > 0$
    * $RVOL$ contracts during *pullback sessions*
        $$RVOL_{contract} = \frac{Mean_{20}(RVOL_i | Close_i < Close_{i-1})}{Mean_{20}(RVOL_i | Close_i >= Close_{i-1})}<0.85$$

### 2. PHASE_2 - Markup

Confirmed uptrend following a high-volume resistance breakout, with aligned upward A/D momentum.

#### Classify rule

* Price & Trend Conditions:
    * $Close_t > SMA_{20} > SMA_{50}$
    * $Slope_{SMA_{20}} > 0.015$ (as percentage)

* Money Flow & Volume Conditions:
    * $Slope_{AD,5} > 0$ (aligned upward momentum)
    * $RVOL > 1.5$ on short-term high breakout sessions
        $$(C_t > \max(H_{t-20 \dots t-1})) \land ( RVOL_t > 1.5 )$$

### 3. PHASE_3 - Distribution

Distribution follows Phase 2, with a flattening trend, wide price swings, and signs of selling pressure.

#### Classify rule

* Price & Trend Conditions:
    * Occurs after Phase 2
    * $|Slope_{SMA_{20}}| \le 0.015$
    * $Range_{20} \ge 0.12$ (wide volatility)

* Money Flow & Volume Conditions:
    * $Slope_{AD,5} < 0$
    * Frequent sessions where $MFM_t < -0.5$ and $RVOL > 1.3$ (usually $>= 20%$)

### 4. PHASE_4 - Markdown

Markdown follows distribution, with price below long-term trend support and elevated selling pressure.

#### Classify rule

* Price & Trend Conditions:
    * $C_t < SMA_{20} < SMA_{50}$
    * $Slope_{SMA_{20}} < -0.015$

* Money Flow & Volume Conditions:
    * $Slope_{AD,20} < 0$ (declining A/D momentum)
    * $RVOL > 1.2$ on down sessions
        $$(C_t < C_{t-1}) \land (RVOL_t > 1.2)$$