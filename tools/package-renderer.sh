#!/bin/bash
# Called from the project root by build-desktop.sh for Apple silicon builds.
set -eu
dest="${1:?missing Contents directory}"
D="$(mktemp -d)"
trap 'rm -rf "$D"' EXIT
curl -fLsS --retry 2 -o "$D/electron.zip" https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-darwin-arm64.zip
echo "4b70082b29acbb746d1a0d4f20290ca7f988f2c07a29a2082b2b3b88bac79b1e  $D/electron.zip" | shasum -a 256 -c -
ditto -x -k "$D/electron.zip" "$D/engine"
app="$D/engine/Electron.app"
res="$app/Contents/Resources"
mkdir -p "$res/app"
cp macOS/Engine/* "$res/app/"
cp "$D/engine/LICENSE" "$D/engine/LICENSES.chromium.html" "$res/"
plutil -replace CFBundleName -string "Home Cinema Renderer" "$app/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string local.series.renderer "$app/Contents/Info.plist"
plutil -replace LSUIElement -bool YES "$app/Contents/Info.plist"
codesign --force --deep -s - "$app"
codesign --verify --deep --strict "$app"
mkdir -p "$dest/Helpers"
ditto --norsrc "$app" "$dest/Helpers/Electron.app"
