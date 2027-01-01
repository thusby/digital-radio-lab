# Experiment 001 · Signals and FIR filters

Both paths start with [fir.yaml](flowgraphs/fir.yaml). It defines a clock at 8 kHz, a unit sine, a two-tap FIR with coefficients [0.5, 0.5] and a series display. Use the commands below from the repository root. The book runs independently of the native SDK.

## Run in a browser

Use Python with venv, Node.js, npm and an authenticated GitHub CLI. The tested build used Python 3.14, Node 22.22.1 and Jupyter Book 2.1.6. The first build needs internet access to fetch dependencies and the pinned MyST theme.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r book/requirements.txt
mkdir -p build
gh api repos/gnuradio/gnuradio4-studio/actions/artifacts/18298909231/zip > build/studio.zip
python scripts/build.py build/studio.zip
python scripts/serve.py
```

Open [the chapter](http://127.0.0.1:8765/) or [the standalone lab](http://127.0.0.1:8765/lab/index.html). Run 1 kHz, change the tone to 3 kHz and run again. Stop cancels an active measurement. Reset restores the 1 kHz preview. The dashed input is computed analytically. The solid output comes from the GNU Radio scheduler in the browser. No radio or DSP server is required.

The server binds to loopback and provides the COOP and COEP headers needed by the threaded runtime. Serve the book at the origin root. Opening an HTML file directly will not work.

**Runtime dependency.** The build verifies the SHA-256 of the original ZIP from [Studio run 52891332551](https://github.com/gnuradio/gnuradio4-studio/actions/runs/52891332551). Keep a local copy. GitHub lists expiry on 31 March 2027. After expiry the same cached ZIP still works. A replacement from [upstream builds](https://github.com/gnuradio/gnuradio4-studio/actions/workflows/wasm-build.yml) requires checking the new digest, updating the pin in the build script and rerunning the tests. This repository contains no third-party binaries.

## Run on Linux

The adapter targets the older GNU Radio 4 SDK with the 4.0.0-git CMake package, GCC 15 and C++23. The installed generator, FIR and FFT headers matched a source checkout at `44275ed221e95e0a70e1c7c26eac2cabd136ff87`. The exact build revision of the installed binaries is unknown. Newer split SDKs may need different aliases or headers.

```sh
export GR_PREFIX="$HOME/opt/gnuradio4"
cmake -S native -B build/native -G Ninja -DCMAKE_PREFIX_PATH="$GR_PREFIX"
cmake --build build/native
LD_LIBRARY_PATH="$GR_PREFIX/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" \
  timeout 20 build/native/fir flowgraphs/fir.yaml > build/native.txt
cat build/native.txt
```

GNU Radio's YAML importer reads the graph. The native runner registers aliases for the older block names, maps `tone_frequency` to `frequency` and `sin` to `Sin`, and replaces the Studio display's first port with a single offline capture. Both runners override the tone in memory for each trial. The saved graph stays unchanged.

## Acceptance checks

Each run generates 9,600 samples. Studio drops its display snapshot at completion, so the browser keeps a snapshot containing at least the first 8,064 samples while the session runs. Keep the tab visible. A short capture fails the measurement. The native runner also checks the total count.

Compare samples 0 through 8,063 to the two-sample average with zero initial history. Compute RMS on indices 64 through 8,063. Require absolute peak error and RMS error at most 0.000001. Browser values below are rounded for display.

| Frequency | Analytical RMS | Native RMS | Chromium WASM RMS |
| ---: | ---: | ---: | ---: |
| 1,000 Hz | 0.6532814824 | 0.6532814963 | 0.65328150 |
| 3,000 Hz | 0.2705980501 | 0.2705980478 | 0.27059805 |

With the server running, use a second shell and a sandbox-capable local Chromium. Set CHROMIUM to the executable path. The test compares the served YAML byte for byte, checks all seven frequencies, exercises stop, reset and restart, and checks a narrow viewport.

```sh
npm install --prefix build/browser playwright-core@1.66.0
NODE_PATH="$PWD/build/browser/node_modules" CHROMIUM="$(command -v chromium)" \
  NATIVE_RESULTS=build/native.txt node tests/browser.cjs
```

The Linux test used Chromium headless shell 151.0.7922.34 in a separate Bubblewrap namespace with external networking disabled. Only use `EXTERNAL_ISOLATION=1` in an equivalent sandbox, since it disables Chromium's own sandbox. Omit NATIVE_RESULTS to check the browser against theory alone. Firefox, Safari and manual graph editing in Studio have not been verified.
