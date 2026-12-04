## Term

- **Pullback Session**: is a trading day in which the price temporarily retreats or moves downward against the prevailing upward trend or within a consolidation range
    $$Close_t < Close_{t-1}$$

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
    * Occurs after Phase 4
    * $abs(Slope_{SMA_{20}}) <= 0.015$ (as percentage)
    * $Range_{20} < 0.12$

* Money Flow & Volume Conditions:
    * $Slope_{AD,5} > 0$
    * $RVOL$ contracts during *pullback sessions*
        $$RVOL_{contract} = \frac{Mean_{20}(RVOL_i | Close_i < Close_{i-1})}{Mean_{20}(RVOL_i | Close_i >= Close_{i-1})}<0.85$$