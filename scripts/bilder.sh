#!/bin/sh
# Gör WebP-varianter (640/1024/1600 px bred) av public/img/*.jpg för srcset.
# Kör efter att en ny bild lagts in: sh scripts/bilder.sh   (kräver cwebp + sips)
set -e
cd "$(dirname "$0")/../public/img"
T=$(mktemp -d)
for f in *.jpg; do
  n=${f%.jpg}; w=$(sips -g pixelWidth "$f" | awk '/pixelWidth/{print $2}')
  for s in 640 1024 1600; do
    [ "$s" -gt "$w" ] && s=$w
    out="$n-$s.webp"; [ -f "$out" ] && continue
    sips --resampleWidth "$s" "$f" --out "$T/$n.jpg" >/dev/null
    cwebp -quiet -q 78 -metadata none "$T/$n.jpg" -o "$out"
  done
done
rm -rf "$T"
