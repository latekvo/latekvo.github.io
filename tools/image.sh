#!/bin/sh
# Adds a photo for an item in src/data/timeline.ts or a hobby in src/data/hobbies.ts:
# tools/image.sh <source image> <item or hobby id> <name>
# Writes public/media/<id>/<name>.webp (1600px) and <name>-sm.webp (720px thumbnail).
# EXIF and XMP (GPS included) are dropped; the colour profile is kept so wide-gamut photos stay true.
set -eu
[ $# -eq 3 ] || { echo "usage: $0 <source image> <item or hobby id> <name>" >&2; exit 1; }
dir="$(dirname "$0")/../public/media/$2"
mkdir -p "$dir"
# Animations need whole frames before resizing; stills drop any canvas left over from a crop.
[ "$(magick identify -ping -format '%n\n' "$1" | head -n 1)" -gt 1 ] && frames=-coalesce || frames=+repage
magick "$1" $frames -auto-orient +profile '!icc,*' -resize '1600x1600>' -quality 80 "$dir/$3.webp"
magick "$1" $frames -auto-orient +profile '!icc,*' -resize '720x720>' -quality 72 "$dir/$3-sm.webp"
echo "{ src: \"/media/$2/$3.webp\", alt: \"\", caption: \"\" }"
