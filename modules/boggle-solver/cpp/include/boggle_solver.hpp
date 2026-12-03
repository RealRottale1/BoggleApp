// Big Boggle (5x5) solver core. Plain, cross-platform C++17: no platform or
// framework dependencies, so the same files build for the Mac CLI, iOS, and
// (later) Android.
#pragma once

#include <cstddef>
#include <string>
#include <vector>

namespace boggle {

constexpr int kBoardSize = 5;
constexpr int kTileCount = kBoardSize * kBoardSize;
constexpr int kMinWordLength = 4;  // counted in letters, not tiles

struct SolveStats {
  double loadMs = 0;        // reading the dictionary file
  double buildMs = 0;       // filtering the dictionary + building the trie
  double dfsMs = 0;         // board search + sorting the results
  size_t dictionaryBytes = 0;  // size of the word list read into memory
  size_t wordsInTrie = 0;   // dictionary words that survived filtering
  size_t trieNodes = 0;
  size_t trieBytes = 0;     // bytes allocated for the trie arena
};

struct SolveResult {
  bool ok = false;
  std::string error;               // set when ok == false
  std::vector<std::string> words;  // unique, lowercase, sorted A-Z
  // paths[i]: tile indices (0-24, row * 5 + col) spelling words[i], in
  // spelling order. One path per word (the first one found).
  std::vector<std::vector<unsigned char>> paths;
  SolveStats stats;
};

// Board string: exactly 25 whitespace-separated tokens, each [a-z]{1,2},
// read left to right, top to bottom. On success fills `tiles`.
bool parseBoard(const std::string& board, std::vector<std::string>& tiles,
                std::string& error);

// Solve using the word list at `dictPath` (one word per line).
SolveResult solve(const std::string& board, const std::string& dictPath);

// Solve using a word list already in memory (same format). Used by tests.
SolveResult solveWithDictionary(const std::string& board, const char* dict,
                                size_t dictLen);

}  // namespace boggle
