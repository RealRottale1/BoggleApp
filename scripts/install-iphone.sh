#!/usr/bin/env bash
# Builds a standalone Release version of Boggle Solver (JS bundled into the app,
# no dev server needed) and installs it on a USB-connected iPhone.
#
# Usage: npm run install-iphone            (auto-detects the paired iPhone)
#        npm run install-iphone -- <UDID>  (pick a specific device)
#
# Re-run every 7 days: free Apple ID installs expire after a week.
set -euo pipefail
cd "$(dirname "$0")/.."

export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
export LANG=en_US.UTF-8
export CI=1

if [ ! -f .env ]; then
  echo "Missing .env in the project root. Copy .env.example to .env and add your API key." >&2
  exit 1
fi

DEVICE="${1:-}"
if [ -z "$DEVICE" ]; then
  JSON="$(mktemp)"
  xcrun devicectl list devices --json-output "$JSON" >/dev/null 2>&1 || true
  DEVICE="$(python3 -I - "$JSON" <<'PY'
import json, sys
try:
    devices = json.load(open(sys.argv[1]))["result"]["devices"]
except Exception:
    devices = []
for d in devices:
    hw, conn = d.get("hardwareProperties", {}), d.get("connectionProperties", {})
    if hw.get("platform") == "iOS" and conn.get("pairingState") == "paired" \
            and conn.get("tunnelState") == "connected":
        print(hw.get("udid", ""))
        break
PY
)"
  rm -f "$JSON"
fi
if [ -z "$DEVICE" ]; then
  echo "No paired iPhone found. Plug it in with a cable, unlock it, and tap Trust if asked." >&2
  exit 1
fi
echo "==> Device: $DEVICE"

echo "==> Generating the iOS project (expo prebuild)..."
npx expo prebuild -p ios --clean >/tmp/bigboggle-prebuild.log 2>&1 \
  || { echo "prebuild failed; see /tmp/bigboggle-prebuild.log" >&2; exit 1; }

# Expo names the Xcode project after the app name ("Boggle Solver" -> BoggleSolver).
WORKSPACE="$(cd ios && ls -d *.xcworkspace | head -1)"
SCHEME="${WORKSPACE%.xcworkspace}"
[ -n "$WORKSPACE" ] || { echo "No Xcode workspace found in ios/" >&2; exit 1; }

# Build output goes outside ~/Documents: iCloud Drive tags files there with
# Finder/File Provider attributes, which code signing rejects ("resource fork,
# Finder information, or similar detritus not allowed").
BUILD_DIR="$HOME/Library/Developer/Xcode/DerivedData/BoggleSolver-install"

echo "==> Building Release (several minutes)..."
(cd ios && xcodebuild -workspace "$WORKSPACE" -scheme "$SCHEME" \
  -configuration Release -destination "id=$DEVICE" -derivedDataPath "$BUILD_DIR" \
  -allowProvisioningUpdates -allowProvisioningDeviceRegistration build) \
  >/tmp/bigboggle-build.log 2>&1 \
  || { grep -E 'error:|detritus|failed' /tmp/bigboggle-build.log | sort -u | head -20 >&2
       echo "Build failed; full log: /tmp/bigboggle-build.log" >&2; exit 1; }

APP="$BUILD_DIR/Build/Products/Release-iphoneos/$SCHEME.app"
[ -d "$APP" ] || { echo "Build finished but $APP is missing; see /tmp/bigboggle-build.log" >&2; exit 1; }

echo "==> Installing on the iPhone..."
xcrun devicectl device install app --device "$DEVICE" "$APP" >/dev/null

echo "==> Done. Open Boggle Solver on your phone (unlock it first)."
