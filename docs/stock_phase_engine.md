## Term

- **Pullback Session**: is a trading day in which the price temporarily retreats or moves downward against the prevailing upward trend or within a consolidation range
    $$Close_t < Close_{t-1}$$

- **High Breakout Session**: a trading session in which an asset's price closes (or trades) above a recent highest price level (resistance or range high), signaling upward momentum and potential trend continuation or a shift into a markup phase
    $$C_t > \max(H_{t-20 \dots t-1})$$

- **Shock Bar Phases**: text-coded stock phases for sessions with an extreme price return combined with unusually high relative volume. The return z-score is $Z_{r,t}$ and the relative volume is $\text{RVOL}_t$.
    - **`SPIKE_UP`** — sudden upward shock:
        $$Z_{r,t} > +2.5 \land \text{RVOL}_t > 2.5$$
    - **`CRASH_DOWN`** — sudden downward shock:
        $$Z_{r,t} < -2.5 \land \text{RVOL}_t > 2.5$$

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

### 5. SPIKE_UP - Sudden upward shock phase

This is a text-coded shock phase, not a numbered Wyckoff phase.

#### Classify rule

* Evaluate this phase before the numbered phases.
* A session is classified as `SPIKE_UP` only when all of the following hold:
    * $Z_{r,t} > +2.5$
    * $\text{RVOL}_t > 2.5$

### 6. CRASH_DOWN - Sudden downward shock phase

This is a text-coded shock phase, not a numbered Wyckoff phase.

#### Classify rule

* Evaluate this phase before the numbered phases.
* A session is classified as `CRASH_DOWN` only when all of the following hold:
    * $Z_{r,t} < -2.5$
    * $\text{RVOL}_t > 2.5$

## Matching policy

* Evaluate rules by ascending priority. If every condition in a rule is satisfied, classify it as an exact match; exact matches take precedence over partial matches.
* If no rule matches exactly, calculate each rule's condition match percentage as the number of satisfied leaf conditions divided by the total leaf conditions.
* Select the partial match with the highest percentage only when it is strictly greater than 60%. Ties use rule priority.
* If the best partial match is 60% or lower, classify the session as `UNCLASSIFIED`.
* Partial-match codes use the `PARTIAL_` prefix (for example, `PARTIAL_PHASE_1`); exact-match codes retain the original phase code.
* The result description identifies `Exact match (100%)` or `Partial match (<percentage>%)`; an unclassified result reports the best candidate percentage when available.