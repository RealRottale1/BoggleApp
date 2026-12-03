cmake_minimum_required(VERSION 3.20)
project(BoggleSolver CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()
set(CMAKE_CXX_FLAGS_RELEASE "-O2 -DNDEBUG")

# Core library: the only part that ships inside the app.
add_library(boggle_core STATIC src/boggle_solver.cpp)
target_include_directories(boggle_core PUBLIC include)
target_compile_options(boggle_core PRIVATE -Wall -Wextra -Wpedantic)

add_executable(boggle_cli cli/main.cpp)
target_link_libraries(boggle_cli PRIVATE boggle_core)

add_executable(boggle_tests tests/solver_tests.cpp)
target_link_libraries(boggle_tests PRIVATE boggle_core)

enable_testing()
add_test(NAME solver_tests COMMAND boggle_tests)
