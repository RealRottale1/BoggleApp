// Mac command-line driver for the solver: prints result count, timings and
// peak memory. Usage:
//   boggle_cli <dictionary> "<25 tiles>" [--print] [--repeat N]
#include <sys/resource.h>

#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>

#include "boggle_solver.hpp"

static double peakRssMb() {
  struct rusage usage {};
  getrusage(RUSAGE_SELF, &usage);
#ifdef __APPLE__
  return usage.ru_maxrss / (1024.0 * 1024.0);  // bytes on macOS/iOS
#else
  return usage.ru_maxrss / 1024.0;  // kilobytes on Linux
#endif
}

int main(int argc, char** argv) {
  if (argc < 3) {
    std::fprintf(stderr, "usage: %s <dictionary> \"<25 tiles>\" [--print] [--repeat N]\n",
                 argv[0]);
    return 2;
  }
  bool print = false;
  int repeat = 1;
  for (int i = 3; i < argc; ++i) {
    if (std::strcmp(argv[i], "--print") == 0) print = true;
    else if (std::strcmp(argv[i], "--repeat") == 0 && i + 1 < argc) repeat = std::atoi(argv[++i]);
  }
  if (repeat < 1) repeat = 1;

  boggle::SolveResult best;
  double bestTotal = 0;
  for (int r = 0; r < repeat; ++r) {
    boggle::SolveResult res = boggle::solve(argv[2], argv[1]);
    if (!res.ok) {
      std::fprintf(stderr, "error: %s\n", res.error.c_str());
      return 1;
    }
    double total = res.stats.loadMs + res.stats.buildMs + res.stats.dfsMs;
    if (r == 0 || total < bestTotal) {
      bestTotal = total;
      best = std::move(res);
    }
  }

  if (print) {
    for (const auto& w : best.words) std::printf("%s\n", w.c_str());
  }
  const auto& s = best.stats;
  std::printf("words found:    %zu\n", best.words.size());
  std::printf("words in trie:  %zu\n", s.wordsInTrie);
  std::printf("trie nodes:     %zu (%.2f MB arena)\n", s.trieNodes, s.trieBytes / (1024.0 * 1024.0));
  std::printf("time (best of %d): load %.2f ms, filter+trie %.2f ms, dfs+sort %.2f ms, total %.2f ms\n",
              repeat, s.loadMs, s.buildMs, s.dfsMs, bestTotal);
  std::printf("peak RSS:       %.2f MB (whole process)\n", peakRssMb());
  return 0;
}
