#!/bin/sh
# Gera os ícones da extensão (duas cartas empilhadas + seta de download).
# Requer ImageMagick 7 (`magick`). Uso: sh scripts/icons.sh
set -eu
cd "$(dirname "$0")/.."
out=extension/icons
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Desenho em 512x512; os tamanhos finais são reduções dele.
magick -size 512x512 xc:none \
  -fill '#22305a' -draw 'roundrectangle 16,16 495,495 104,104' \
  -fill '#5b6b94' -draw 'push graphic-context translate 214,236 rotate -14 roundrectangle -104,-144 104,144 30,30 pop graphic-context' \
  -fill '#f5f1e6' -draw 'roundrectangle 180,104 396,408 30,30' \
  -fill '#e0a526' \
    -draw 'roundrectangle 266,150 310,268 22,22' \
    -draw 'polygon 218,232 358,232 288,306' \
    -draw 'roundrectangle 224,334 352,366 16,16' \
  "$tmp/icon-512.png"

for s in 16 32 48 128; do
  magick "$tmp/icon-512.png" -filter Lanczos -resize "${s}x${s}" "$out/icon-$s.png"
done
echo "ícones gerados em $out"
