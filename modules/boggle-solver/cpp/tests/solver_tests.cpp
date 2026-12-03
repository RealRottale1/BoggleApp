// Solver tests using tiny inline dictionaries. Filler tiles are "z", so a
// dictionary word made only of z's is a handy positive control.
#include <algorithm>
#include <cstdio>
#include <initializer_list>
#include <string>
#include <utility>
#include <vector>

#include "boggle_solver.hpp"

using boggle::SolveResult;
using Words = std::vector<std::string>;

static int failures = 0;
static int checks = 0;

#define CHECK(cond)                                                     \
  do {                                                                  \
    ++checks;                                                           \
    if (!(cond)) {                                                      \
      std::printf("FAIL %s:%d: %s\n", __FILE__, __LINE__, #cond);       \
      ++failures;                                                       \
    }                                                                   \
  } while (0)

// size x size filler tiles with some positions overridden (index = row * size + col).
static std::string board(std::initializer_list<std::pair<int, const char*>> set,
                         const char* filler = "z", int size = 5) {
  std::vector<std::string> t(size * size, filler);
  for (const auto& p : set) t[p.first] = p.second;
  std::string s;
  for (size_t i = 0; i < t.size(); ++i) s += (i ? " " : "") + t[i];
  return s;
}

static SolveResult run(const std::string& b, const std::string& dict) {
  return boggle::solveWithDictionary(b, dict.data(), dict.size());
}

static bool has(const SolveResult& r, const char* w) {
  return std::find(r.words.begin(), r.words.end(), w) != r.words.end();
}

static void testNoTileReuse() {
  // a(0) b(1): "abab" needs a and b twice; "abzz" is a positive control.
  auto r = run(board({{0, "a"}, {1, "b"}}), "abab\nabzz\n");
  CHECK(r.ok);
  CHECK(!has(r, "abab"));
  CHECK(has(r, "abzz"));
}

static void testMultiLetterTile() {
  // t(0) o(1) o(2) th(3): finds "tooth"; "toot" would need only the t of "th".
  auto r = run(board({{0, "t"}, {1, "o"}, {2, "o"}, {3, "th"}}), "tooth\ntoot\n");
  CHECK(r.ok);
  CHECK(has(r, "tooth"));
  CHECK(!has(r, "toot"));
}

static void testPathsReturned() {
  // Path = tile indices in spelling order; "th" is one tile, so 4 tiles.
  auto r = run(board({{0, "t"}, {1, "o"}, {2, "o"}, {3, "th"}}), "tooth\nzzzz\n");
  CHECK(r.ok);
  CHECK(r.paths.size() == r.words.size());
  CHECK(r.words == Words({"tooth", "zzzz"}));
  CHECK(r.paths[0] == std::vector<unsigned char>({0, 1, 2, 3}));
  // Every path: distinct tiles, consecutive tiles adjacent.
  for (const auto& p : r.paths) {
    for (size_t i = 1; i < p.size(); ++i) {
      int dr = p[i] / 5 - p[i - 1] / 5, dc = p[i] % 5 - p[i - 1] % 5;
      CHECK(dr >= -1 && dr <= 1 && dc >= -1 && dc <= 1 && (dr || dc));
    }
    std::vector<unsigned char> sorted(p);
    std::sort(sorted.begin(), sorted.end());
    CHECK(std::adjacent_find(sorted.begin(), sorted.end()) == sorted.end());
  }
  // A diagonal path.
  auto d = run(board({{0, "a"}, {6, "b"}, {12, "c"}, {18, "d"}}), "abcd\n");
  CHECK(d.paths.size() == 1 && d.paths[0] == std::vector<unsigned char>({0, 6, 12, 18}));
}

static void testQuTile() {
  auto r = run(board({{0, "qu"}, {1, "i"}, {2, "t"}, {3, "e"}}), "quite\nqite\n");
  CHECK(r.ok);
  CHECK(r.words == Words({"quite"}));
}

static void testShortWordsExcluded() {
  auto r = run(board({{0, "t"}, {1, "o"}, {2, "o"}, {3, "th"}}), "too\noot\nzz\nzzz\nzzzz\n");
  CHECK(r.ok);
  CHECK(r.words == Words({"zzzz"}));
}

static void testLengthCountsLettersNotTiles() {
  // "then" is 3 tiles (th, e, n) but 4 letters, so it qualifies.
  auto r = run(board({{0, "th"}, {1, "e"}, {2, "n"}}), "then\n");
  CHECK(r.ok);
  CHECK(has(r, "then"));
}

static void testDuplicatePathsReportedOnce() {
  // An all-z board reaches "zzzz" by hundreds of paths.
  auto r = run(board({}), "zzzz\n");
  CHECK(r.ok);
  CHECK(r.words == Words({"zzzz"}));
}

static void testDiagonalAdjacency() {
  auto r = run(board({{0, "a"}, {6, "b"}, {12, "c"}, {18, "d"}}), "abcd\n");
  CHECK(r.ok);
  CHECK(has(r, "abcd"));
}

static void testNoRowWrapAround() {
  // Tile 4 (row 0, col 4) and tile 5 (row 1, col 0) are not neighbours.
  auto r = run(board({{3, "r"}, {4, "a"}, {5, "p"}, {6, "s"}}), "raps\n");
  CHECK(r.ok);
  CHECK(!has(r, "raps"));
}

static void testSortedOutput() {
  // "zzzz" is discovered first (from tile 0) but must sort after "abcd".
  auto r = run(board({{20, "a"}, {21, "b"}, {22, "c"}, {23, "d"}}), "zzzz\nabcd\n");
  CHECK(r.ok);
  CHECK(r.words == Words({"abcd", "zzzz"}));
}

static void testDictionaryHygiene() {
  // Uppercase is normalised; CRLF tolerated; apostrophes, hyphens, digits and
  // accented letters cause the word to be skipped.
  std::string dict = "TOOTH\r\ntoo'th\nzz-zz\nzzz9\nzzz\xC3\xA9\nzzzz\n";
  auto r = run(board({{0, "t"}, {1, "o"}, {2, "o"}, {3, "th"}}), dict);
  CHECK(r.ok);
  CHECK(r.words == Words({"tooth", "zzzz"}));
}

static void testInvalidBoardsRejected() {
  std::vector<std::string> tiles24(24, "a"), tiles26(26, "a");
  auto join = [](const std::vector<std::string>& v) {
    std::string s;
    for (const auto& t : v) s += t + " ";
    return s;
  };
  const std::string bad[] = {
      "",
      join(tiles24),
      join(tiles26),
      board({{7, "abc"}}),        // 3 letters
      board({{7, "1"}}),          // digit
      board({{7, "$"}}),          // symbol
      board({{7, "A"}}),          // uppercase (the app lowercases first)
      board({{7, "\xC3\xA9"}}),   // accented letter (UTF-8 "é")
      board({{7, "a_"}}),         // underline/orientation mark
      board({{7, "##"}}),         // only a single # is a dead space
      board({{7, "a#"}}),
      board({}, "z", 3),          // 3x3 (9 tiles)
      board({}, "z", 7),          // 7x7 (49 tiles)
  };
  for (const auto& b : bad) {
    auto r = run(b, "zzzz\n");
    CHECK(!r.ok);
    CHECK(!r.error.empty());
  }
  // Extra whitespace between tokens is fine.
  auto ok = run("  " + board({}) + "\n", "zzzz\n");
  CHECK(ok.ok);
}

static void testFourByFour() {
  // 4x4: minimum word length is 3. "ab" stays excluded.
  auto r = run(board({{0, "c"}, {1, "a"}, {2, "t"}}, "z", 4), "cat\nca\nzzz\n");
  CHECK(r.ok);
  CHECK(r.boardSize == 4);
  CHECK(r.words == Words({"cat", "zzz"}));
  // Row wrap on 4x4: tile 3 (row 0, col 3) and tile 4 (row 1, col 0) are not neighbours.
  auto w = run(board({{2, "r"}, {3, "a"}, {4, "p"}}, "z", 4), "rap\n");
  CHECK(w.ok && !has(w, "rap"));
}

static void testSixBySix() {
  // 6x6: minimum is 4, so "cat" is excluded; path uses row * 6 + col.
  auto r = run(board({{30, "c"}, {31, "a"}, {32, "t"}, {33, "s"}}, "z", 6), "cat\ncats\n");
  CHECK(r.ok);
  CHECK(r.boardSize == 6);
  CHECK(r.words == Words({"cats"}));
  CHECK(r.paths.size() == 1 && r.paths[0] == std::vector<unsigned char>({30, 31, 32, 33}));
  // All-z 6x6: a long word using many tiles, reported once.
  auto z = run(board({}, "z", 6), "zzzzzzzzzzzz\n");
  CHECK(z.ok && z.words == Words({"zzzzzzzzzzzz"}));
}

static void testDeadSpaces() {
  // c a t s in row 0 with a dead space in the middle: "cats" is broken,
  // and nothing can route around it (row 1 is all dead spaces too).
  std::string b = board({{0, "c"}, {1, "a"}, {2, "#"}, {3, "t"}, {4, "s"},
                         {5, "#"}, {6, "#"}, {7, "#"}, {8, "#"}, {9, "#"}});
  auto r = run(b, "cats\ncazz\n");
  CHECK(r.ok);
  CHECK(!has(r, "cats"));
  // Dead spaces never appear in a path.
  for (const auto& p : r.paths) {
    for (unsigned char t : p) CHECK(t != 2 && (t < 5 || t > 9));
  }
  // Routing around a dead space diagonally still works.
  auto d = run(board({{0, "c"}, {1, "#"}, {6, "a"}, {2, "t"}, {3, "s"}}), "cats\n");
  CHECK(d.ok && has(d, "cats"));
  // A board that is all dead spaces solves to nothing.
  auto e = run(board({}, "#"), "zzzz\n");
  CHECK(e.ok && e.words.empty());
}

static void testMissingDictionaryFile() {
  auto r = boggle::solve(board({}), "/nonexistent/words.txt");
  CHECK(!r.ok);
  CHECK(!r.error.empty());
}

int main() {
  testNoTileReuse();
  testMultiLetterTile();
  testPathsReturned();
  testQuTile();
  testShortWordsExcluded();
  testLengthCountsLettersNotTiles();
  testDuplicatePathsReportedOnce();
  testDiagonalAdjacency();
  testNoRowWrapAround();
  testSortedOutput();
  testDictionaryHygiene();
  testInvalidBoardsRejected();
  testFourByFour();
  testSixBySix();
  testDeadSpaces();
  testMissingDictionaryFile();
  std::printf("%d/%d checks passed\n", checks - failures, checks);
  return failures == 0 ? 0 : 1;
}
