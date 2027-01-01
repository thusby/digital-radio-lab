# Digital Radio Laboratory

How can a receiver scanning five channels per second recognise an ALE call when it spends only 200 ms on each channel and a complete redundant word takes 392 ms?

That is one of the questions we want to explore in this laboratory. We can move the start of a call through the listening window, watch the energy in each of the eight tones and mark two events on the same timeline. When should the receiver stop scanning? When can it tell who is calling?

**Project status** — Initial design. The [project plan](PLAN.md) describes the first experiments. No runnable flowgraphs, browser build or handbook chapters are available yet.

## The Interactive Handbook of Digital Radio

The aim is to build a handbook alongside a collection of reproducible [GNU Radio 4](https://github.com/gnuradio/gnuradio4) experiments. Each chapter should give readers three ways to work with the same signal.

- **Explore** a question in the browser. Change a parameter, listen to the result and inspect the waveform.
- **Experiment** with the flowgraph in GNU Radio 4 Studio. Replace a block and compare the results on identical input.
- **Build** locally with a downloadable flowgraph, reference data and a documented software version.

The first subject is second-generation Automatic Link Establishment (2G ALE). We will follow a single word from bits to audio and back, then look at acquisition, scanning and the exchange between two stations. A clause index will connect the experiments to [MIL-STD-188-141D with Change 1, Appendix A](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=67563).

## A lab for more than one modem

A fading channel, a tone detector or a way to measure errors can be useful across many experiments. We want to keep these parts reusable as we explore weak-signal modes such as WSPR and FT8, 3G ALE, STANAG HF modems and digital voice.

The lab will use public specifications and publish the inputs needed to repeat each example. Readers should be able to reproduce the work without access to a private project or a radio.

See the [roadmap and verification criteria](PLAN.md) for the proposed first build and the questions still open.

AI tools assisted with drafting the project documentation.
