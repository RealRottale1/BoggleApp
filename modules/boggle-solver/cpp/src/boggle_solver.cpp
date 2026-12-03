#include "boggle_solver.hpp"

#include <algorithm>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <memory>

namespace boggle {
namespace {

using Clock = std::chrono::steady_clock;

double msSince(Clock::time_point start) {
  return std::chrono::duration<double, std::milli>(Clock::now() - start).count();
}

// Longest possible word: every tile used, every tile two letters.
constexpr int kMaxWordLength = kMaxTileCount * 2;

// Trie node. Children are 32-bit node indices; index 0 is the root, which is
// never anyone's child, so 0 also means "no child".
// 26 * 4 + 2 bytes -> 108 bytes with padding (vs ~216 with 64-bit pointers).
struct Node {
  uint32_t child[26];
  uint8_t isWord;
  uint8_t found;  // already reported in this solve (dedupes multiple paths)
};

// Node arena made of fixed-size blocks. Blocks are allocated as needed and
// never move, so growing the trie never copies existing nodes (a single
// std::vector would copy everything on each doubling, briefly holding two
// copies). At most one partly used block is wasted.
class Trie {
 public:
  Trie() { allocNode(); }  // root

  Node& at(uint32_t i) { return blocks_[i >> kBlockShift][i & kBlockMask]; }

  void insert(const uint8_t* word, int len) {
    uint32_t n = 0;
    for (int i = 0; i < len; ++i) {
      uint32_t next = at(n).child[word[i]];
      if (next == 0) {
        next = allocNode();
        at(n).child[word[i]] = next;
      }
      n = next;
    }
    at(n).isWord = 1;
  }

  size_t nodeCount() const { return count_; }
  size_t bytes() const { return blocks_.size() * kBlockSize * sizeof(Node); }

 private:
  static constexpr int kBlockShift = 12;  // 4096 nodes (~432 KB) per block
  static constexpr uint32_t kBlockSize = 1u << kBlockShift;
  static constexpr uint32_t kBlockMask = kBlockSize - 1;

  uint32_t allocNode() {
    if ((count_ & kBlockMask) == 0) {
      blocks_.emplace_back(new Node[kBlockSize]());  // zero-initialised
    }
    return count_++;
  }

  std::vector<std::unique_ptr<Node[]>> blocks_;
  uint32_t count_ = 0;
};

struct Tile {
  uint8_t len;         // 0 = dead space (blank die)
  uint8_t letters[2];  // 0..25
};

struct Board {
  int size;
  int tileCount;
  Tile tiles[kMaxTileCount];
  uint8_t adj[kMaxTileCount][8];  // neighbour tile indices (8-way), blanks excluded
  uint8_t adjCount[kMaxTileCount];

  Board(const std::vector<std::string>& tileStrs, int n) : size(n), tileCount(n * n) {
    for (int t = 0; t < tileCount; ++t) {
      const std::string& s = tileStrs[t];
      bool blank = s.size() == 1 && s[0] == kBlankToken;
      tiles[t].len = blank ? 0 : static_cast<uint8_t>(s.size());
      for (int i = 0; i < tiles[t].len; ++i) {
        tiles[t].letters[i] = static_cast<uint8_t>(s[i] - 'a');
      }
    }
    for (int t = 0; t < tileCount; ++t) {
      int r = t / n, c = t % n;
      adjCount[t] = 0;
      for (int dr = -1; dr <= 1; ++dr) {
        for (int dc = -1; dc <= 1; ++dc) {
          int nr = r + dr, nc = c + dc;
          if ((dr || dc) && nr >= 0 && nr < n && nc >= 0 && nc < n &&
              tiles[nr * n + nc].len > 0) {
            adj[t][adjCount[t]++] = static_cast<uint8_t>(nr * n + nc);
          }
        }
      }
    }
  }
};

// Quick-reject filter for dictionary words. It only rejects words that cannot
// possibly be on the board; the DFS still does the real validation.
//  - letterMask: every letter on the board (spec step 1).
//  - startMask:  letters a word can start with (first letter of some tile).
//  - endMask:    letters a word can end with (last letter of some tile).
//  - pairOk[x]:  letters that can directly follow x in a word, either inside
//                one tile ("t"->"h" in "th") or across two neighbouring tiles
//                (last letter of a tile -> first letter of a neighbour).
struct QuickFilter {
  uint32_t letterMask = 0, startMask = 0, endMask = 0;
  uint32_t pairOk[26] = {};

  explicit QuickFilter(const Board& b) {
    for (int t = 0; t < b.tileCount; ++t) {
      const Tile& tile = b.tiles[t];
      if (tile.len == 0) continue;  // dead space
      uint8_t first = tile.letters[0], last = tile.letters[tile.len - 1];
      for (int i = 0; i < tile.len; ++i) letterMask |= 1u << tile.letters[i];
      startMask |= 1u << first;
      endMask |= 1u << last;
      if (tile.len == 2) pairOk[first] |= 1u << last;
      for (int k = 0; k < b.adjCount[t]; ++k) {
        pairOk[last] |= 1u << b.tiles[b.adj[t][k]].letters[0];
      }
    }
  }
};

struct Found {
  std::string word;
  std::vector<unsigned char> path;
};

class Searcher {
 public:
  Searcher(Trie& trie, const Board& board, int minWordLength, std::vector<Found>& out)
      : trie_(trie), board_(board), minLen_(minWordLength), out_(out) {}

  void run() {
    for (int t = 0; t < board_.tileCount; ++t) {
      if (board_.tiles[t].len > 0) dfs(t, 0, 0, 0, 0);  // never start on a dead space
    }
  }

 private:
  // Step onto tile `t` from trie node `node`. The tile contributes all of its
  // letters; if any letter has no trie child the whole branch is pruned.
  void dfs(int t, uint32_t node, uint64_t visited, int len, int depth) {
    const Tile& tile = board_.tiles[t];
    path_[depth] = static_cast<unsigned char>(t);
    for (int i = 0; i < tile.len; ++i) {
      node = trie_.at(node).child[tile.letters[i]];
      if (node == 0) return;
      buf_[len++] = static_cast<char>('a' + tile.letters[i]);
    }
    Node& n = trie_.at(node);
    if (n.isWord && !n.found && len >= minLen_) {
      n.found = 1;
      out_.push_back({std::string(buf_, len),
                      std::vector<unsigned char>(path_, path_ + depth + 1)});
    }
    visited |= uint64_t{1} << t;
    for (int k = 0; k < board_.adjCount[t]; ++k) {
      int nb = board_.adj[t][k];
      if (!(visited & (uint64_t{1} << nb))) dfs(nb, node, visited, len, depth + 1);
    }
  }

  Trie& trie_;
  const Board& board_;
  int minLen_;
  std::vector<Found>& out_;
  char buf_[kMaxWordLength];
  unsigned char path_[kMaxTileCount];  // tiles of the current path, in order
};

bool isSpace(char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r'; }

void solveParsed(const std::vector<std::string>& tileStrs, int size, const char* dict,
                 size_t dictLen, SolveResult& result) {
  Board board(tileStrs, size);
  QuickFilter filter(board);
  const int minLen = minWordLengthForSize(size);
  result.boardSize = size;

  // Stream the dictionary once: lowercase, reject non a-z, reject < 4 letters,
  // apply the quick filter, insert survivors into the trie.
  auto buildStart = Clock::now();
  Trie trie;
  uint8_t word[kMaxWordLength];
  int len = 0;
  bool bad = false;
  size_t kept = 0;
  auto endWord = [&]() {
    if (!bad && len >= minLen && ((filter.endMask >> word[len - 1]) & 1u)) {
      trie.insert(word, len);
      ++kept;
    }
    len = 0;
    bad = false;
  };
  for (size_t i = 0; i < dictLen; ++i) {
    unsigned char c = static_cast<unsigned char>(dict[i]);
    if (c == '\n') { endWord(); continue; }
    if (c == '\r' || bad) continue;
    if (c >= 'A' && c <= 'Z') c = static_cast<unsigned char>(c - 'A' + 'a');
    if (c < 'a' || c > 'z') { bad = true; continue; }
    int l = c - 'a';
    uint32_t allowed = len == 0 ? filter.startMask : filter.pairOk[word[len - 1]];
    if (!((filter.letterMask >> l) & 1u) || !((allowed >> l) & 1u) ||
        len == kMaxWordLength) {
      bad = true;
      continue;
    }
    word[len++] = static_cast<uint8_t>(l);
  }
  endWord();
  result.stats.buildMs = msSince(buildStart);
  result.stats.wordsInTrie = kept;
  result.stats.trieNodes = trie.nodeCount();
  result.stats.trieBytes = trie.bytes();

  // Search every starting tile, then sort. Dedupe happens via Node::found.
  auto dfsStart = Clock::now();
  std::vector<Found> found;
  Searcher searcher(trie, board, minLen, found);
  searcher.run();
  std::sort(found.begin(), found.end(),
            [](const Found& a, const Found& b) { return a.word < b.word; });
  result.words.reserve(found.size());
  result.paths.reserve(found.size());
  for (auto& f : found) {
    result.words.push_back(std::move(f.word));
    result.paths.push_back(std::move(f.path));
  }
  result.stats.dfsMs = msSince(dfsStart);
  result.ok = true;
}

}  // namespace

int minWordLengthForSize(int boardSize) { return boardSize <= 4 ? 3 : 4; }

bool parseBoard(const std::string& board, std::vector<std::string>& tiles,
                int& size, std::string& error) {
  tiles.clear();
  size_t i = 0, n = board.size();
  while (true) {
    while (i < n && isSpace(board[i])) ++i;
    if (i >= n) break;
    size_t start = i;
    while (i < n && !isSpace(board[i])) ++i;
    tiles.emplace_back(board, start, i - start);
  }
  size = 0;
  for (int n = kMinBoardSize; n <= kMaxBoardSize; ++n) {
    if (tiles.size() == static_cast<size_t>(n * n)) size = n;
  }
  if (size == 0) {
    error = "Board must have 16, 25 or 36 tiles (4x4, 5x5 or 6x6), got " +
            std::to_string(tiles.size()) + ".";
    return false;
  }
  for (size_t t = 0; t < tiles.size(); ++t) {
    const std::string& s = tiles[t];
    bool blank = s.size() == 1 && s[0] == kBlankToken;
    bool valid = blank || (s.size() >= 1 && s.size() <= 2);
    if (!blank) {
      for (char c : s) valid = valid && c >= 'a' && c <= 'z';
    }
    if (!valid) {
      error = "Tile " + std::to_string(t + 1) + " (\"" + s +
              "\") must be 1 or 2 lowercase letters a-z, or # for a dead space.";
      return false;
    }
  }
  return true;
}

SolveResult solveWithDictionary(const std::string& board, const char* dict,
                                size_t dictLen) {
  SolveResult result;
  std::vector<std::string> tiles;
  int size = 0;
  if (!parseBoard(board, tiles, size, result.error)) return result;
  solveParsed(tiles, size, dict, dictLen, result);
  return result;
}

SolveResult solve(const std::string& board, const std::string& dictPath) {
  SolveResult result;
  std::vector<std::string> tiles;
  int size = 0;
  if (!parseBoard(board, tiles, size, result.error)) return result;  // fail fast

  auto loadStart = Clock::now();
  std::FILE* f = std::fopen(dictPath.c_str(), "rb");
  if (!f) {
    result.error = "Could not open dictionary: " + dictPath;
    return result;
  }
  std::string data;
  if (std::fseek(f, 0, SEEK_END) == 0) {
    long size = std::ftell(f);
    if (size > 0) {
      data.resize(static_cast<size_t>(size));
      std::rewind(f);
      data.resize(std::fread(&data[0], 1, data.size(), f));
    }
  }
  std::fclose(f);
  result.stats.loadMs = msSince(loadStart);
  result.stats.dictionaryBytes = data.size();
  if (data.empty()) {
    result.error = "Dictionary is empty or unreadable: " + dictPath;
    return result;
  }

  solveParsed(tiles, size, data.data(), data.size(), result);
  return result;
}

}  // namespace boggle
