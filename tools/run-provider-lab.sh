#!/bin/bash
# Keep the signed app and its profile untouched. Only run our lab entry point.
set -euo pipefail
umask 077
for arg in "$@"; do
  case "$arg" in
    --night|--provider=*|--movie=*|--episode=*) ;;
    *) echo "Unsupported lab flag" >&2; exit 2 ;;
  esac
done
cd "$(dirname "$0")/.."
helper="$HOME/Applications/Home Cinema.app/Contents/Helpers/Electron.app"
codesign --verify --deep --strict "$helper"
node --check tools/provider-lab.cjs
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
ditto --norsrc "$helper" "$d/Lab.app"
cp tools/provider-lab.cjs "$d/Lab.app/Contents/Resources/app/main.cjs"
codesign --force -s - "$d/Lab.app"
codesign --verify --deep --strict "$d/Lab.app"
TMPDIR="$d/" "$d/Lab.app/Contents/MacOS/Electron" "$@" 2>"$d/engine.log"
