// Boggle solver core for 4x4 (Boggle), 5x5 (Big Boggle) and 6x6 (Super Big
// Boggle) boards. Plain, cross-platform C++17: no platform or framework
// dependencies, so the same files build for the Mac CLI, iOS, and (later)
// Android.
#pragma once

#include <cstddef>
#include <string>
#include <vector>

namespace boggle {

constexpr int kMinBoardSize = 4;
constexpr int kMaxBoardSize = 6;
constexpr int kMaxTileCount = kMaxBoardSize * kMaxBoardSize;

// Token for a dead space (blank die): it can't be used in any word.
constexpr char kBlankToken = '#';

// Minimum word length in letters (not tiles): 3 on 4x4, 4 on 5x5 and 6x6.
int minWordLengthForSize(int boardSize);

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
  int boardSize = 0;               // 4, 5 or 6
  std::vector<std::string> words;  // unique, lowercase, sorted A-Z
  // paths[i]: tile indices (row * size + col) spelling words[i], in
  // spelling order. One path per word (the first one found).
  std::vector<std::vector<unsigned char>> paths;
  SolveStats stats;
};

// Board string: 16, 25 or 36 whitespace-separated tokens (4x4, 5x5, 6x6),
// read left to right, top to bottom. Each token is 1-2 letters a-z, or "#"
// for a dead space. On success fills `tiles` and `size`.
bool parseBoard(const std::string& board, std::vector<std::string>& tiles,
                int& size, std::string& error);

// Solve using the word list at `dictPath` (one word per line).
SolveResult solve(const std::string& board, const std::string& dictPath);

// Solve using a word list already in memory (same format). Used by tests.
SolveResult solveWithDictionary(const std::string& board, const char* dict,
                                size_t dictLen);

}  // namespace boggle
