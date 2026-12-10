# Pivot Points

A Pivot Point is a price level calculated from the previous trading session's OHLC data:

- **High (H):** The highest traded price.
- **Low (L):** The lowest traded price.
- **Close (C):** The final traded price.

Pivot levels are reference points used to identify possible support and resistance areas. They are not guaranteed forecasts.

## Standard Pivot

The standard Pivot Point is calculated as:

$$
P=\frac{H+L+C}{3}
$$

For the next trading session:

$$
P_{t+1}=\frac{H_t+L_t+C_t}{3}
$$

The trading range is:

$$
R_t=H_t-L_t
$$

## Support Levels

### S1

The first support level is calculated as:

$$
S1_{t+1}=2P_{t+1}-H_t
$$

S1 is usually the nearest support area below the Pivot.

### S2

The second support level is calculated as:

$$
S2_{t+1}=P_{t+1}-R_t
$$

Substituting the trading range:

$$
S2_{t+1}=P_{t+1}-\left(H_t-L_t\right)
$$

S2 is generally farther below the Pivot than S1.

## Resistance Levels

The first resistance level is:

$$
R1_{t+1}=2P_{t+1}-L_t
$$

The second resistance level is:

$$
R2_{t+1}=P_{t+1}+R_t
$$

Substituting the trading range:

$$
R2_{t+1}=P_{t+1}+\left(H_t-L_t\right)
$$

R1 is generally the nearest resistance area above the Pivot, while R2 is farther away.

## Calculation Example

Assume the previous session has:

| Variable | Value |
|---|---:|
| High | 52.0 |
| Low | 48.0 |
| Close | 50.0 |

### Pivot

$$
P=\frac{52+48+50}{3}=50
$$

### Trading Range

$$
R=52-48=4
$$

### Support Levels

$$
S1=2\times50-52=48
$$

$$
S2=50-4=46
$$

### Resistance Levels

$$
R1=2\times50-48=52
$$

$$
R2=50+4=54
$$

The resulting levels are:

| Level | Price |
|---|---:|
| R2 | 54 |
| R1 | 52 |
| Pivot | 50 |
| S1 | 48 |
| S2 | 46 |

## Interpretation

The distance between the Pivot levels can help describe a possible trading range:

- Price trading above the Pivot may indicate that buyers have the short-term advantage.
- Price trading below the Pivot may indicate that sellers have the short-term advantage.
- S1 and S2 are potential support areas.
- R1 and R2 are potential resistance areas.
- The Pivot, support, and resistance levels may act as zones rather than exact price targets.

If price approaches a support level, demand may become stronger. If price approaches a resistance level, selling pressure may become stronger. These reactions are not guaranteed.

## Common Uses

### Identifying Support and Resistance

Pivot levels provide predefined areas where price may slow, pause, or reverse.

### Defining Entry Areas

Traders may examine price behavior near S1 or S2 for possible entries if other conditions confirm demand.

### Defining Exit or Risk Areas

Pivot levels may be used to define profit targets or stop-loss areas. A target above R1 or R2 is a resistance-based interpretation, while a stop below S1 or S2 is a support-based interpretation.

## Pivot Level Limitations

- Pivot levels are derived from historical OHLC data and do not predict future price.
- Large market gaps may cause price to move across several levels before reacting.
- A support or resistance level can be broken.
- Level effectiveness varies with market trend, liquidity, and volatility.
- Pivot calculations should be combined with volume, trend, and other technical indicators.

## Formula Summary

Given the previous session's high, low, and close:

$$
P=\frac{H+L+C}{3}
$$

$$
S1=2P-H
$$

$$
S2=P-\left(H-L\right)
$$

$$
R1=2P-L
$$

$$
R2=P+\left(H-L\right)
$$
