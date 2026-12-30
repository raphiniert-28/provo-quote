#!/usr/bin/env bash
# Kopiert die gebündelte Kiri:Moto-Engine aus einem lokalen grid-apps-Klon nach vendor/kiri/.
#
# Voraussetzung (einmalig):
#   git clone https://github.com/GridSpace/grid-apps.git ~/dev/grid-apps
#   cd ~/dev/grid-apps && npm install && npm run setup
#
# Benutzung (im Repo-Ordner):
#   ./scripts/kiri-update.sh            # nimmt ~/dev/grid-apps
#   ./scripts/kiri-update.sh /pfad/zu/grid-apps

set -euo pipefail

GRID="${1:-$HOME/dev/grid-apps}"
ZIEL="$(cd "$(dirname "$0")/.." && pwd)/vendor/kiri"

if [ ! -d "$GRID" ]; then
  echo "grid-apps nicht gefunden unter: $GRID" >&2
  exit 1
fi

echo "→ Baue Kiri-Pakete (Produktion, minifiziert) in $GRID"
( cd "$GRID" && node bin/esbuild.config.mjs prod )

mkdir -p "$ZIEL"
cp "$GRID/src/pack/kiri-eng.js"  "$ZIEL/kiri-eng.js"
cp "$GRID/src/pack/kiri-work.js" "$ZIEL/kiri-work.js"
cp "$GRID/src/pack/kiri-pool.js" "$ZIEL/kiri-pool.js"
cp "$GRID/license.md"            "$ZIEL/LICENSE.md"

VERSION="$(node -p "require('$GRID/package.json').version")"
COMMIT="$(cd "$GRID" && git rev-parse --short HEAD)"
echo "grid-apps $VERSION ($COMMIT), gebaut am $(date +%Y-%m-%d)" > "$ZIEL/VERSION.txt"

echo "✓ Kopiert nach $ZIEL:"
ls -lh "$ZIEL"
