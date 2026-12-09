# Ultimate Boggle Solver

**Photograph a Boggle board. Get every word on it.**

An iPhone app for Boggle (4x4), Big Boggle (5x5) and Super Big Boggle (6x6). A vision model turns pixels into tiles, and a C++ solver on the phone turns tiles into hundreds or thousands of words, searching a 370,105-line dictionary in milliseconds.

## The pipeline

```mermaid
flowchart LR
    A[📷 Photo] --> B[Downscale<br/>+ JPEG]
    B --> C[Claude vision<br/>JSON schema]
    C --> D[Validate]
    D --> E[Editable grid]
    E --> F[C++ solver]
    F --> G[Words + paths]
    D -. any failure .-> E
```

### 1. Pixels to a photo the model can read

[prepareImage.ts](src/vision/prepareImage.ts) caps the long edge at 2576 px and encodes a JPEG at quality 0.85.

### 2. Photo to tiles

[detectBoard.ts](src/vision/detectBoard.ts) sends the image to Claude (`claude-sonnet-5-5`) with [a prompt](src/vision/prompt.ts) written for real dice:

- Dice land at any rotation. The underline on a die tells `M` from `W` and `N` from `Z`.
- Two-letter dice (`Qu`, `Th`, `Er`) are one tile.
- Blank dice are dead spaces, written `#`.
- The grid size (4, 5 or 6) is detected from the photo.

Structured outputs hold the reply to a fixed shape:

```json
{ "valid": true, "size": 4, "board": "t a r e s o i n e t s l a r e d" }
```

### 3. Trust, but verify

[parseResponse.ts](src/vision/parseResponse.ts) checks the tile count, every token, and that the stated size matches. You then confirm the board on an editable grid. A bad photo, timeout or API error opens an empty grid with the reason, so you can always type the board in.

### 4. Tiles to words

The [solver](modules/boggle-solver/cpp/src/boggle_solver.cpp) is plain C++17, and everything from here on runs offline.

**Throw away most of the dictionary first.** Before building anything, each word is checked against the board: its letters must exist, it must start and end where a tile can, and every adjacent letter pair must be possible between neighbouring tiles (or inside one two-letter tile). A word is dropped at its first impossible letter.

**Build a compact trie from the survivors.** Nodes live in fixed-size blocks and link by 32-bit index, so a node is 108 bytes instead of about 216 with pointers, and growing the trie never copies it.

**Search the board.** A depth-first search starts on every tile and moves in 8 directions:

- A 64-bit mask stops a tile being reused.
- A branch is cut as soon as no word continues that way.
- A two-letter tile contributes both letters or neither.
- A flag on each trie node reports each word once, however many paths spell it.
- The first path found is kept, so the app can highlight it.

Words need 3+ letters on 4x4 and 4+ on 5x5 and 6x6.

### 5. Across the native boundary

```
TypeScript → Expo module (Swift) → Objective-C++ bridge → C++
```

The solve runs off the JavaScript thread. [A config plugin](plugins/withBoggleWords.js) bundles the dictionary into the app.

### 6. Results

Words are grouped by length, longest first. Tap one to trace its path on the board, or copy it to look it up. **Edit board** lets you fix a tile and solve again.

## Performance

Measured on an Apple M1 Max with the full dictionary, best of 10 runs. These are Mac figures; an iPhone will differ.

| Board | Words found | Dictionary words kept | Total time | Peak memory (process) |
|---|---:|---:|---:|---:|
| 4x4 | 771 | 2,575 | 6.4 ms | 7.5 MB |
| 5x5 | 1,074 | 6,293 | 6.9 ms | 8.9 MB |
| 6x6 | 1,763 | 9,693 | 7.5 ms | 10.8 MB |

On the 6x6 board, the filter keeps under 3% of the dictionary, and the search and sort take 0.6 ms.

Reproduce the 6x6 row:

```sh
npm run test:solver   # builds into ./build and runs the tests
./build/boggle_cli assets/boggleWords.txt "s e r a t d p i n o l e a t e s r d e s i n g l o r a th e r t a s i n e" --repeat 10
```

## Running it

This is a personal project, installed with a free Apple ID and not on the App Store.

### Setup

1. Install Xcode and sign in with your Apple ID (Settings › Accounts).
2. `brew install node cocoapods cmake`, then `npm install`.
3. Set `appleTeamId` and the bundle identifier in [app.json](app.json) to your own.
4. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_VISION_API_KEY` to an Anthropic API key.
5. On the iPhone, trust the Mac and turn on Settings › Privacy & Security › **Developer Mode**.

> **The API key is built into the app.** Never share a build, and keep a spend limit on the key.

### Install (and reinstall every 7 days)

Free Apple ID installs stop opening after 7 days. Plug in the unlocked iPhone and run:

```sh
npm run install-iphone
```

This builds a standalone Release version and installs it. If the phone says **Untrusted Developer**, trust your Apple ID under Settings › General › VPN & Device Management.

### Development

- **Checks:** `npx tsc --noEmit`, `npx expo lint`, `npm run test:solver`
- **Live reload:** run `npx expo run:ios --device` once, then `npx expo start --dev-client --lan`. Native, `app.json` and `modules/` changes need a rebuild.
- **Vision settings:** model, effort, image size and timeout are in [config.ts](src/config.ts).

### Troubleshooting

- **No paired iPhone found:** unlock, re-plug with a data cable, and tap Trust.
- **Signing fails:** check you're still signed in under Xcode › Settings › Accounts.
- **Couldn't detect a valid board:** the reason is shown under the message. Hold a tile for 2 seconds to toggle a dead space while typing the board in.

## Layout

| Path | Contents |
|---|---|
| `App.tsx`, `src/screens/` | Home → Preview → Edit → Results |
| `src/vision/` | Image prep, prompt, API call, parsing |
| `modules/boggle-solver/` | Expo module, bridge and C++ solver, CLI, tests |
| `plugins/`, `scripts/` | Dictionary bundling, iPhone install |

Design decisions are logged in [SPEC.md](SPEC.md).
