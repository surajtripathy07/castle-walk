#!/bin/sh
# sh tools/rebuild.sh          build index.html (the common room), boys.html, girls.html and assets from src
# BAKE=1 sh tools/rebuild.sh   also redo the light of the common room and the dormitories first
# BAKE=dorm sh tools/rebuild.sh   redo only the two dormitories' light (for changes in dlayout.js or dscene.js); BAKE=boys or BAKE=girls does one
set -eu
room=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
[ ! -f "$room/../../castle/host.js" ] || cp "$room/../../castle/host.js" "$room/src/host.js"
cp -R "$room/src" "$room/tools" "$room/package.json" "$work/"
cd "$work"
# Installed outside the room so the folder that ships never carries node_modules.
npm install --silent --no-audit --no-fund
if [ "${BAKE:-}" = 1 ]; then
  node tools/bake.mjs src/inputs
  cp src/inputs/vol.bin src/inputs/floor.png src/inputs/bake.json "$room/src/inputs/"
fi
for who in boys girls; do
  case "${BAKE:-}" in 1|dorm|$who)
    node tools/bake-dorm.mjs $who src/inputs/$who
    mkdir -p "$room/src/inputs/$who"
    cp src/inputs/$who/vol.bin src/inputs/$who/floor.png src/inputs/$who/bake.json "$room/src/inputs/$who/" ;;
  esac
done
node tools/build.mjs out
node tools/castle.mjs && cp ./*castle.json "$room/"
rm -rf "$room/assets"
cp -R out/. "$room/"
echo "rebuilt $room"
