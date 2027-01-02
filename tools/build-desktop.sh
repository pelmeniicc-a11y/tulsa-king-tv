#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out="${1:-$PWD/build/Home Cinema.app}"
dest="$(mktemp -d)/Home Cinema.app/Contents"
tv="${SERIES_TV:-TV}"
mkdir -p "$dest/MacOS" "$dest/Resources/TV"
cp macOS/Series.icns "$dest/Resources/"
cp -R "$tv"/{*.js,*.css,*.html,*.png,*.svg,*.vtt,art,thumbs,covers,CREDITS.txt} "$dest/Resources/TV/"
cat >"$dest/Info.plist" <<'PLIST'
<plist version="1.0"><dict>
<key>CFBundleDisplayName</key><string>Home Cinema</string>
<key>CFBundleName</key><string>Home Cinema</string>
<key>CFBundleIdentifier</key><string>local.series.player</string>
<key>CFBundleExecutable</key><string>Home Cinema</string>
<key>CFBundleIconFile</key><string>Series</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>6.8.0</string>
<key>CFBundleVersion</key><string>680</string>
<key>NSLocalNetworkUsageDescription</key><string>Check your Denon sound mode when you select Denon diagnostics.</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc -module-cache-path "${CLANG_MODULE_CACHE_PATH:-$PWD/.build/modules}" -O macOS/Desktop/*.swift -o "$dest/MacOS/Home Cinema"
if [ "$(uname -m)" = arm64 ];then
  bash tools/package-renderer.sh "$dest"
fi
xattr -cr "${dest%/Contents}"
codesign --force -s - "${dest%/Contents}"
codesign --verify --deep --strict "${dest%/Contents}"
mkdir -p "$(dirname "$out")"
ditto --norsrc "${dest%/Contents}" "$out"
codesign --verify --deep --strict "$out"
