cmake_minimum_required(VERSION 3.25)
project(fir_lab LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 23)
find_package(gnuradio4 CONFIG REQUIRED)
add_executable(fir main.cpp)
target_link_libraries(fir PRIVATE gnuradio4::gr-basic gnuradio4::gr-filter gnuradio4::gnuradio-blocklib-core)
# The legacy package lists the shared registry before its static consumers.
target_link_options(fir PRIVATE -Wl,--no-as-needed)
