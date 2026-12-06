#!/bin/sh
# Copies the web game into dist/ (for checks) and shell/TheWatchmaker/Bundle (offline copy inside the app).
set -e
cd "$(dirname "$0")/.."
for out in dist shell/TheWatchmaker/Bundle; do
  rm -rf "$out"; mkdir -p "$out"
  cp -R index.html haptics-test.html css js "$out"/
  [ -d assets ] && cp -R assets "$out"/
done
echo "built: dist/ and shell/TheWatchmaker/Bundle/"
