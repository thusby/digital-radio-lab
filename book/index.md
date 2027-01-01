# Experiment 001 · Signals and FIR filters

Why does a two-sample average pass a low tone but soften a high one?
At 8,000 samples per second, the previous sample is just 125 microseconds old.
At 1 kHz that puts it 45° behind the current sample. At 3 kHz the gap is
135°, so the two samples tend to cancel.

Choose **1 kHz** and press **Run**. Compare the dashed input with the measured
output. Now try **3 kHz**, keeping the filter unchanged.

```{iframe} /lab/index.html
:width: 100%
:title: Interactive GNU Radio FIR experiment
```

[Open the full laboratory](/lab/index.html) · [Download the GNU Radio graph](/lab/fir.yaml)

## Predict the result

The two coefficients are both 0.5. Each output is the mean of the present
sample and its predecessor.

- Output sample **y[n] = (x[n] + x[n − 1]) / 2**
- Amplitude gain **|H(f)| = |cos(π f / 8000)|**, with frequency in hertz

A unit sine has RMS amplitude **1/√2**. Multiply by the filter gain to
predict the output. These are reference values even when WebAssembly is unavailable.

| Tone | Gain | Output RMS |
| ---: | ---: | ---: |
| 1,000 Hz | 0.923880 | 0.653281 |
| 2,000 Hz | 0.707107 | 0.500000 |
| 3,000 Hz | 0.382683 | 0.270598 |

At what frequency would the gain reach zero? Consider a sampled signal
alternating between +1 and −1. What does each adjacent pair add up to?

## Inspect the measurement

The clock supplies 9,600 ticks. The extra ticks give the display time to publish
the first 8,064 samples before the session closes. We skip the first 64 samples
and measure one second of output. The spectrum shows the first 256 samples of
that second. The frequency choices land on exact 31.25 Hz bins, so the
rectangular window contains whole cycles.

The [native runner and test instructions](https://github.com/thusby/digital-radio-lab#experiment-001)
use the same saved graph. Compare both runtimes at 1 and 3 kHz before changing
the coefficients.
