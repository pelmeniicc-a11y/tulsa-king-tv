#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
app="$PWD/.build/Series.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp macOS/Source/Info.plist "$app/Contents/"
cp macOS/Series.icns "$app/Contents/Resources/"
swiftc -module-cache-path .build/modules macOS/Source/*.swift -o "$app/Contents/MacOS/Series"
if [ -n "${FFMPEG_BIN:-}" ]; then
  cp "$FFMPEG_BIN" "$app/Contents/MacOS/ffmpeg"
  codesign --force -s - "$app/Contents/MacOS/ffmpeg"
fi
codesign --force -s - "$app"
codesign --verify --deep "$app"
