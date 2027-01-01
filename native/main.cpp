#include <gnuradio-4.0/Scheduler.hpp>
#include <gnuradio-4.0/Graph_yaml_importer.hpp>
#include <gnuradio-4.0/basic/ClockSource.hpp>
#include <gnuradio-4.0/basic/SignalGenerator.hpp>
#include <gnuradio-4.0/filter/time_domain_filter.hpp>
#include <cmath>
#include <fstream>
#include <iostream>
#include <numbers>

// Replace the Studio display with a lossless offline capture on the legacy SDK.
struct Capture : gr::Block<Capture> {
    gr::PortIn<float> in;
    std::string endpoint;
    std::uint32_t window_size = 0, update_ms = 0;
    GR_MAKE_REFLECTABLE(Capture, in, endpoint, window_size, update_ms);
    static inline std::vector<float> samples;
    void processOne(float x) noexcept { samples.push_back(x); }
};

void adapt(std::string& yaml, std::string_view key, std::string_view value) {
    auto pos = yaml.find(key);
    if (pos == std::string::npos || yaml.find(key, pos + 1) != std::string::npos)
        throw std::runtime_error("Expected one occurrence of " + std::string(key));
    yaml.replace(pos, key.size(), value);
}

int main(int argc, char** argv) try {
    if (argc != 2) throw std::runtime_error("Usage: fir flowgraphs/fir.yaml");
    std::ifstream file(argv[1]);
    if (!file) throw std::runtime_error("Cannot open flowgraph");
    std::string source{std::istreambuf_iterator<char>(file), {}};
    gr::BlockRegistry blocks;
    gr::SchedulerRegistry schedulers;
    blocks.insert<gr::basic::ClockSource<uint8_t>>("=gr::blocks::basic::ClockSource");
    blocks.insert<gr::basic::SignalGenerator<float>>("=gr::blocks::basic::SignalGenerator<float32>");
    blocks.insert<gr::filter::fir_filter<float>>("=gr::blocks::filter::fir_filter<float32>");
    blocks.insert<Capture>("=gr::studio::StudioSeriesSink<float32>");
    gr::PluginLoader loader(blocks, schedulers, {});
    adapt(source, "tone_frequency:", "frequency:");
    adapt(source, "signal_type: sin", "signal_type: Sin");
    adapt(source, "in#0", "in");

    for (int hz : {1000, 3000}) {
        auto yaml = source;
        if (hz == 3000) adapt(yaml, "frequency: !!float32 1000.0", "frequency: !!float32 3000.0");
        auto& samples = Capture::samples;
        samples.clear();
        samples.reserve(9600);
        auto graph = gr::loadGrc(loader, yaml);
        gr::scheduler::Simple<> scheduler;
        if (!scheduler.exchange(std::move(*graph)) || !scheduler.runAndWait())
            throw std::runtime_error("Scheduler failure");
        if (samples.size() != 9600) throw std::runtime_error("Unexpected capture size " + std::to_string(samples.size()));
        double power = 0, peak = 0;
        auto tone = [hz](int i) { return i < 0 ? 0. : std::sin(2 * std::numbers::pi * hz * i / 8000); };
        for (int i = 0; i < 8064; ++i) {
            double x = samples[static_cast<size_t>(i)];
            if (!std::isfinite(x)) throw std::runtime_error("Non-finite output");
            peak = std::max(peak, std::abs(x - (tone(i) + tone(i - 1)) / 2));
            if (i >= 64) power += x * x;
        }
        double rms = std::sqrt(power / 8000);
        std::cout << std::format("{} Hz  RMS {:.10f}  peak error {:.3g}\n", hz, rms, peak);
        if (peak > 1e-6 || std::abs(rms - std::cos(std::numbers::pi * hz / 8000) / std::sqrt(2.)) > 1e-6)
            throw std::runtime_error("Reference mismatch");
    }
} catch (const std::exception& error) {
    std::cerr << error.what() << '\n';
    return 1;
}
