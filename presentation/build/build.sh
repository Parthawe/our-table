#!/bin/zsh
# Rebuild the deck, the PDF and per-slide PNGs. Run from the repo root.
#   PPTXGEN_MODULES=<dir>/node_modules presentation/build/build.sh <png-out-dir>
# Needs Node with pptxgenjs, Python with Pillow, Keynote, and Caveat installed (presentation/fonts).
set -e
python3 presentation/build/prepare_assets.py
NODE_PATH="$PPTXGEN_MODULES" "${NODE:-node}" presentation/build/build_deck.js
zip -dq presentation/our-table-final.pptx '*/' || true
OUTDIR="${1:a}"
rm -rf "$OUTDIR" && mkdir -p "$OUTDIR"
osascript presentation/build/export_keynote.applescript "$PWD/presentation/our-table-final.pptx" "$PWD/presentation/our-table-final.pdf" "$OUTDIR"
for f in "$OUTDIR"/*.png; do n=${f:t}; mv "$f" "$OUTDIR/slide-${n##*.0}"; done 2>/dev/null || true
