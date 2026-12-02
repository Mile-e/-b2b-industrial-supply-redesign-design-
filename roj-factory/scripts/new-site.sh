#!/usr/bin/env bash
# Napravi novi sajt iz startera i specifikacije.
#   scripts/new-site.sh <spec> <ime-sajta>
#   npr. scripts/new-site.sh dental-demo dental-demo-a
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SPEC="${1:?spec (npr. dental-demo)}"; NAME="${2:?ime sajta}"
SRC="$ROOT/specs/$SPEC"; DEST="$ROOT/sites/$NAME"
[[ -d "$SRC/content" ]] || { echo "Nema $SRC/content" >&2; exit 1; }
[[ -e "$DEST" ]] && { echo "$DEST već postoji" >&2; exit 1; }
mkdir -p "$DEST"
tar -C "$ROOT/starter" --exclude=./node_modules --exclude=./dist --exclude=./.astro --exclude=./content --exclude=./public/images -cf - . | tar -C "$DEST" -xf -
mkdir -p "$DEST/content" "$DEST/public/images"
cp "$SRC"/content/*.json "$DEST/content/"
cp "$SRC"/assets/images/* "$DEST/public/images/"
cp "$SRC"/assets/manifest.json "$DEST/content/assets.json"
( cd "$DEST" && npm install --no-audit --no-fund --silent )
echo "Sajt spreman: $DEST"
