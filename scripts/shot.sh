#!/bin/sh
# Takes a 1440x900 screenshot of a live demo and writes the two WebP sizes the site uses.
# Usage: scripts/shot.sh <slug> <url>
# Then set "image": "/img/projects/<slug>.webp" in data/projects.json.
set -e
slug="$1"; url="$2"
[ -n "$slug" ] && [ -n "$url" ] || { echo "usage: scripts/shot.sh <slug> <url>"; exit 1; }
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --user-data-dir="$tmp/profile" --window-size=1440,900 --virtual-time-budget=8000 \
  --screenshot="$tmp/shot.png" "$url" >/dev/null 2>&1
cwebp -quiet -q 80 -m 6 -resize 1280 800 "$tmp/shot.png" -o "public/img/projects/$slug.webp"
cwebp -quiet -q 78 -m 6 -resize 640 400 "$tmp/shot.png" -o "public/img/projects/$slug-640.webp"
rm -rf "$tmp"
echo "public/img/projects/$slug.webp and $slug-640.webp written"
