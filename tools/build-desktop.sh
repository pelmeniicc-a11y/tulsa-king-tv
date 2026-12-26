#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out="${1:-$PWD/build/Series.app}"
dest="$(mktemp -d)/Series.app/Contents"
tv="${SERIES_TV:-TV}"
mkdir -p "$dest/MacOS" "$dest/Resources/TV"
cp macOS/Series.icns "$dest/Resources/"
cp -R "$tv"/{*.js,*.css,*.html,*.png,*.svg,*.vtt,art,thumbs,covers,CREDITS.txt} "$dest/Resources/TV/"
cat >"$dest/Info.plist" <<'PLIST'
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Series</string>
<key>CFBundleIdentifier</key><string>local.series.player</string>
<key>CFBundleExecutable</key><string>Series</string>
<key>CFBundleIconFile</key><string>Series</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>6.0.0</string>
<key>CFBundleVersion</key><string>600</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc -O macOS/Desktop/main.swift -o "$dest/MacOS/Series"
xattr -cr "${dest%/Contents}"
codesign --force -s - "${dest%/Contents}"
codesign --verify --deep --strict "${dest%/Contents}"
mkdir -p "$(dirname "$out")"
ditto --norsrc "${dest%/Contents}" "$out"
codesign --verify --deep --strict "$out"
