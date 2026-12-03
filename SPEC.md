# Big Boggle Solver: Project Spec

This file is the source of truth for the project. Claude Code cannot see the chat where it was written, so everything decided so far is here.

**Do not diverge from this spec.** If something is ambiguous, or you think a change would be better, ask me and wait for an answer. Do not assume.

---

## 0. How to work with me

- Start in **Plan mode**. Your first reply should restate your understanding, list any questions, and propose a plan for Milestones 0 and 1 only. Then wait for my approval.
- Work in the milestones in section 9. Stop at the end of each one so I can test it on my iPhone.
- I pay per token from prepaid credits, so keep usage lean:
  - **Never open, cat, or print `words.txt`.** It has 300K+ lines. Use `wc -l` and `head -n 5` if you need to inspect it.
  - Keep sessions focused. Tell me when a `/clear` would help.
- Ask at most one or two questions at a time.
- Check current official docs (React Native, Expo, Apple, Anthropic API) instead of relying on memory for APIs, versions, and model IDs.

---

## 1. What we are building

A mobile app for the board game **Big Boggle** (5x5 board). The flow:

1. I take a photo of the board.
2. A vision model reads the board into a string (or says it isn't a valid board).
3. I confirm or fix the board on an editable 5x5 grid.
4. A native C++ solver finds every possible word.
5. The words are shown in an organized list, and I can scan another board.

**Scope and environment**

- Personal use only. No App Store, no distribution.
- Framework: React Native with TypeScript.
- Dev machine: MacBook (Xcode, Node.js LTS, VS Code).
- Test device: my iPhone (13 or 14), installed via Xcode with a **free Apple ID** (no paid Apple Developer Program). I understand the install expires after 7 days and must be rebuilt.
- Android is not being built now, but do not block it: keep the C++ core cross-platform and avoid iOS-only code in the JS layer where practical.
- **Proposed approach (confirm in Plan):** Expo with a **development build** (not Expo Go), using prebuild and a local native module to host the C++ code. If Expo cannot cleanly host the C++ module, propose bare React Native and ask me before switching.

---

## 2. Board rules

- The board is 5x5 = **25 tiles**, read **left to right, top to bottom**.
- Each tile holds **1 or 2 letters**, a to z only (for example `a`, `th`, `qu`, `ch`, `ol`). The set of two-letter tiles is not fixed, so treat any 1-2 letter tile as valid.
- The board is passed around as one **lowercase, space-separated string of 25 tokens**, for example: `a b ch l e ...`
- If any tile contains a symbol, digit, or non-English letter, the board is **not valid** (for photo detection).
- The physical dice have orientation marks (an underline) to help tell letters apart, such as M vs W. That is a visual aid for the model only. **Never include it in the string or the code.**

---

## 3. Screens and flow

**Home**
- A single button in the center: "Take Photo".
- It opens the system camera. Handle camera permission denial with a clear message.
- Camera only. No photo library picker.

**Photo preview**
- Show the captured photo with **Submit** and **Retake**.
- On Submit, show a loading state ("Reading board...") and call the vision API (section 4).

**Edit board**
- A **5x5 editable grid**.
- If detection succeeded, the grid is prefilled with a message like "Check the board and fix any mistakes."
- If detection failed (invalid board, API error, timeout, parse failure), the grid is **empty** with a message like "Couldn't detect a valid board. Enter it manually."
- Each cell accepts **1 or 2 letters a to z only**. Input is auto-lowercased. Display can be capitalized (for example `Th`), but store lowercase.
- The **Solve** button is enabled only when all 25 cells are filled.
- A secondary "Retake photo" action returns to Home.

**Results**
- See section 6.

---

## 4. Vision: photo to board string

- Exactly **one API call** per scan, to the Anthropic Messages API, with the image plus a text prompt.
- Model: set in a single config constant. Default **`claude-sonnet-5-5`**. Upgrade candidate **`claude-opus-5-5`**. Verify the model IDs and the image request format in the current Anthropic docs.
- Image prep: downscale so the long edge is about 1568 px (confirm the currently recommended size in the docs), compress to JPEG, send as base64.
- Use low or zero temperature if the model supports it.

**Prompt requirements**
1. Decide whether the image shows a Big Boggle board with a 5x5 grid of letter tiles.
2. If it is not a valid board, return `{"valid": false}`.
3. If it is valid, return `{"valid": true, "board": "<25 space-separated lowercase tokens, left to right, top to bottom>"}`.
4. A board is **invalid** if the grid is not exactly 5x5, or any tile has a symbol, digit, or non-a-to-z character, or any tile has more than 2 letters.
5. Tell the model the dice are rotated at random angles, that the underline is only an orientation aid (use it to tell letters like M and W apart), and that the underline must not appear in the output.
6. Output **JSON only**, with no extra text.
7. If a single tile is hard to read, give a best guess. I can fix it on the edit screen. (See open items.)

**Parsing and validation (app side)**
- Strip code fences if present, then `JSON.parse`.
- Validate: the board splits on whitespace into **exactly 25 tokens**, each matching `^[a-z]{1,2}$` after lowercasing.
- Anything that fails goes to the empty manual-entry grid. Network errors and timeouts do the same, with a clear message.

---

## 5. Solver (C++)

Compiled into the app as a native module. The solver runs **entirely on the phone**, and it is called as a function, not a subprocess. Build the core as plain, cross-platform C++ (CMake-friendly) so it can be tested on the Mac without the app.

**Interface (suggested)**
- Input: the board string (25 tokens) and the path to the bundled word list.
- Output: a sorted array of unique lowercase words.
- Validate the board string (25 tokens, each `^[a-z]{1,2}$`) and return a clear error otherwise.

**Dictionary**
- `assets/words.txt`, one word per line, bundled with the app. I will provide this file.
- Normalize each word to lowercase. **Skip any word containing a character outside a to z** (apostrophes, hyphens, digits, accents).
- **Skip words with 3 letters or fewer.** The minimum is 4 letters. Length counts letters, not tiles, so `tooth` has length 5.

**Algorithm**
1. Build a set of all individual **letters** appearing in any tile (so tile `ch` contributes `c` and `h`).
2. Read the dictionary word by word. If a word contains a letter not in that set, skip it. This is only a quick reject, and the DFS does the real validation.
3. Insert the surviving words into a **trie**. Each node has 26 child links (a=0 ... z=25) and a Boolean `isWord`. If `isWord` is true, the path to that node is a word.
4. Run **DFS** from each of the 25 tiles over the 8 neighboring tiles (including diagonals). Rules:
   - A tile **cannot be reused** within a single word path.
   - A tile contributes **all** its letters, in order. For tile `th`, step through `t` then `h` in the trie. If either step has no child, prune that branch. A tile can never contribute only its first letter.
   - Example: you have `too` and step onto tile `th`, so the word becomes `tooth`.
   - **Prune** as soon as the current trie node has no matching child, so impossible extensions are never explored. For example, if `rat` leads nowhere with the remaining neighbors, do not try `ratz` or `ratm`.
   - When the node after consuming a whole tile has `isWord` true and the length is 4 or more, add the word.
5. Return the unique words, deduplicated and sorted.

**Optimization**
- I want the **fastest and most memory-efficient** approach. DFS is the chosen method, but recursion vs. an explicit stack is your call. Path depth is at most 25 tiles.
- Keep the trie semantics above, but you may implement nodes in a contiguous arena with 32-bit indices instead of raw pointers if that saves memory.
- A full trie with 26 pointers per node can be large for a 300K-word list (each node is roughly 200 bytes with 64-bit pointers). Measure it.
- Report **solve time and peak memory** on the Mac and on the iPhone. Flag it to me if either looks high, and propose alternatives **before** changing the design.

**Tests (Milestone 1)**
- A word that would require reusing a tile is **not** found.
- Multi-letter tile: a path through tiles `t`, `o`, `o`, `th` finds `tooth`. A word that needs only `t` from tile `th` is not found.
- Words of 3 letters or fewer are excluded.
- A word reachable by two different paths appears **once**.
- Invalid board strings are rejected.
- Use a tiny custom dictionary for these tests, and the real list for timing and memory.

---

## 6. Results screen

- Show the total word count at the top.
- Group words **by length** (longest group first), each group with a header showing the length and the count in that group.
- Inside each group, sort **alphabetically (A to Z)**.
- A **"Scan another board"** button returns to Home and clears all state.

---

## 7. Config and secrets

- The vision API key comes from a local `.env` file. **Add `.env` to `.gitignore`** and commit a `.env.example` with placeholder values.
- Name the variable something like `EXPO_PUBLIC_VISION_API_KEY`. **Do not call it `ANTHROPIC_API_KEY`**, so it stays separate from Claude Code's own authentication.
- This key ends up inside the app bundle. That is acceptable only because the app is for my personal use and will never be shared or published.
- Keep the model name in one config file so it can be changed in one place.

---

## 8. Accuracy test harness (Milestone 5)

My target is a valid board detected **at least 95% of the time**.

Build a small script outside the app (for example `tools/eval/`) that:
- Reads a folder of my board photos plus a JSON file of ground-truth board strings (and some non-board photos that should come back invalid).
- Calls the model with the same prompt and image prep as the app.
- Reports: valid-board detection rate, exact-board match rate, per-tile accuracy, and the false-valid rate on non-board photos.
- Can compare **claude-sonnet-5-5** and **claude-opus-5-5** side by side, with approximate cost per scan.

I will provide 20 to 30 photos. Do not run the harness against my API credits without asking first.

---

## 9. Milestones

Stop after each one so I can test.

- **M0: Project and pipeline.** Scaffold the app, get a "hello world" development build running on my iPhone (signing, Developer Mode). This proves the build pipeline.
- **M1: C++ solver, standalone.** Command-line build on the Mac, with the tests in section 5 and timing and memory numbers.
- **M2: Bridge.** Call the C++ solver from JS on my iPhone with a hardcoded board, and show the results.
- **M3: UI.** Home, camera, preview, edit grid, and results, using a **mocked** vision result.
- **M4: Vision integration.** The real API call, parsing and validation, and the failure-to-manual-entry flow.
- **M5: Accuracy harness.** Run it on my photos and recommend a model.
- **M6: Polish.** Loading states, error handling, and a short README that covers the 7-day reinstall.

---

## 10. Open items (ask me, don't guess)

- **Word list.** I will provide `words.txt`. Do not download or choose one yourself without asking.
- **Unreadable tile.** The default in this spec is best guess, with me editing on the grid. Confirm with me before changing it.
- **Results ordering.** The default is groups by length (longest first), A to Z inside each group. Confirm with me if you see a reason to change it.
- **Expo vs. bare React Native.** Confirm in your first Plan.

## 11. Out of scope (do not add unless I ask)

- Photo library picker
- Scoring, timers, or game modes
- Highlighting a word's path on the board
- Showing the captured photo next to the edit grid
- Accounts, analytics, or cloud storage
- App Store builds and an Android build
- Any vision model outside the Claude family

---

## 12. Decisions log

Settled since the spec was written:

- **Expo vs. bare React Native:** Expo (SDK 58), with a development build via `expo-dev-client` and a local Expo module. The module uses an Objective-C++ shim over the plain C++ core. Confirmed in the M0/M1 plan.
- **Word list:** provided as `assets/boggleWords.txt` (370,105 lines) and committed to git. Wherever this spec says `words.txt`, it means this file.
- **Bundle ID:** `com.realrottale1.bigboggle`, signed with the free Personal Team.
- **M0:** done on 2026-12-03. The Hello world dev build runs on the iPhone.
- **Added after M4 at the owner's request (2026-12-03):** highlighting a word's path on the board (previously out of scope), an Edit board button on the results screen that re-opens the grid prefilled for re-solving, and a Copy button on each word. The solver now returns each word's tile path. The vision image is sent at 2576 px (high-resolution tier) with effort `medium`, both approved instead of the 1568 px in section 4. Navigation is a simple screen switch, with no Expo Router.
- **Board sizes and dead spaces (2026-12-03, at the owner's request):** 4x4 (Boggle), 5x5 (Big Boggle) and 6x6 (Super Big Boggle) are all supported. The board string has 16, 25 or 36 tokens. `#` marks a dead space (a blank die), which no word can use. Dead spaces are allowed on every size. The minimum word length is **3 letters on 4x4** and 4 on 5x5 and 6x6. The vision model returns `{"valid", "size", "board"}` and detects the size and the dead spaces. On the edit screen, a size selector is always shown, so the user picks the size when a scan fails, and long-pressing a cell toggles a dead space. The app icon is `assets/myIcon.png`.
