#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${TIZEN_PROFILE:?Set TIZEN_PROFILE to your local Samsung signing profile name}"
src=${1:-TV}
case "$src" in TV|CustomHome|Backup/TV-1.0.3|Backup/dod-pieci-player) ;; *) echo "Unsupported project" >&2; exit 1;; esac
tizen build-web -- "$PWD/$src"
tizen package -t wgt -s "$TIZEN_PROFILE" -- "$PWD/$src/.buildResult"
