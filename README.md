# Ultimate Boggle Solver

A personal iPhone app (**Boggle Solver** on the home screen) for **Boggle** (4x4), **Big Boggle** (5x5) and **Super Big Boggle** (6x6). Take a photo of the board, Claude reads the letters, board size and any dead spaces (blank dice), you fix any mistakes on the grid, and a native C++ solver lists every word (3+ letters on 4x4, 4+ on 5x5 and 6x6). Tap a word to see its path on the board, or copy it to look up the definition. On the edit grid, long-press a tile to mark a dead space.

Personal use only. It is installed with a free Apple ID and is not on the App Store. The project spec and decisions log are in [SPEC.md](SPEC.md).

## Reinstall every 7 days (the usual task)

Apps installed with a free Apple ID **stop opening after 7 days**. Nothing is lost. Just reinstall:

1. Plug the iPhone into the Mac with a cable and unlock it.
2. In a terminal in this folder, run:
   ```sh
   npm run install-iphone
   ```
   This takes a few minutes. It builds a standalone **Release** version (no Mac or Wi-Fi needed afterwards) and installs it on the phone.
3. Open Boggle Solver on the phone.

If the phone says **"Untrusted Developer"**, go to Settings › General › VPN & Device Management, tap your Apple ID, then tap **Trust**.

## One-time setup (already done on this Mac)

- **Xcode**, signed in with your Apple ID (Xcode › Settings › Accounts). This gives you a free "Personal Team" (`appleTeamId` in [app.json](app.json)).
- **Node.js LTS, CocoaPods, CMake:** `brew install node cocoapods cmake`, then `npm install`.
- **iPhone:** trust this Mac, and turn on Settings › Privacy & Security › **Developer Mode**.
- **API key:** copy `.env.example` to `.env` and set `EXPO_PUBLIC_VISION_API_KEY` to an Anthropic API key from platform.claude.com. `.env` is git-ignored. The key is built into the app, which is acceptable only because the app is never shared. Keep a spend limit on the key.

## Settings

[src/config.ts](src/config.ts) has the vision model (`claude-sonnet-5-5`; upgrade candidate `claude-opus-5-5`), effort, image size and timeout. Reinstall after changing it.

## Project layout

| Path | What |
|---|---|
| `App.tsx`, `src/screens/` | Screens: Home → Preview → Edit board → Results (a simple screen switch) |
| `src/vision/` | Photo prep, the Claude prompt, the API call, and response parsing |
| `modules/boggle-solver/` | Local Expo module: Swift → Objective-C++ bridge → C++ solver (`cpp/`) |
| `plugins/withBoggleWords.js` | Bundles `assets/boggleWords.txt` (the dictionary) into the app |
| `scripts/install-iphone.sh` | Release build + install (`npm run install-iphone`) |
| `assets/myIcon.png` | App icon (1024x1024 PNG) |

## Development

- **Solver tests (Mac):** `npm run test:solver`
- **Solver timing:** `./build/boggle_cli assets/boggleWords.txt "<25 tiles>" --repeat 5`
- **Dev build with live reload:** run `npx expo run:ios --device` once (or the xcodebuild steps in `scripts/install-iphone.sh` with `-configuration Debug`). Then run `npx expo start --dev-client --lan`. If the app can't find the server, tap "Enter URL manually" and enter `http://<Mac's IP>:8081`.
- After adding a package with native code, or changing `app.json`, the C++ code or `modules/`, rebuild and reinstall. A dev-server reload isn't enough.
- **Checks:** `npx tsc --noEmit` and `npx expo lint`.

## Troubleshooting

- **"No paired iPhone found":** unlock the phone, re-plug the cable, and tap Trust. Use an Apple data cable (some cables only charge).
- **Build fails on signing:** open Xcode › Settings › Accounts and check that you're still signed in.
- **"Couldn't detect a valid board":** the reason is shown under the message. You can type the board in by hand.
