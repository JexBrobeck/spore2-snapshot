#!/usr/bin/env bash
# Work-limited comparison. The light scene is vsync-capped at 60 Hz on this GPU, so it cannot show a cost
# difference. 400 animated animals pushes past the display budget on both pins.
# R3 also runs unbounded (faunaMatrices raised) so the bounded figure has an honest counterpart.
set -u
BASE="$1"
NODE="$BASE/.tools/node-v24.23.0-win-x64/node.exe"
export NODE_PATH="$BASE/.tools/pw/node_modules"
cd "$BASE"
: > "$BASE/measurements/heavy-status.txt"

"$NODE" .tools/pw/measure.mjs --root "$BASE/R2-baseline" --label R2h --scenes forest,grass \
  --repeats 3 --extra '&faunaAnim=400' --out "$BASE/measurements/r2-heavy.json" \
  > "$BASE/measurements/r2-heavy.log" 2>&1
echo "R2h exit=$? $(date -Is)" >> "$BASE/measurements/heavy-status.txt"

"$NODE" .tools/pw/measure.mjs --root "$BASE/R3-fauna" --label R3h --scenes forest,grass \
  --repeats 3 --extra '&faunaAnim=400' --out "$BASE/measurements/r3-heavy.json" \
  > "$BASE/measurements/r3-heavy.log" 2>&1
echo "R3h exit=$? $(date -Is)" >> "$BASE/measurements/heavy-status.txt"

"$NODE" .tools/pw/measure.mjs --root "$BASE/R3-fauna" --label R3u --scenes forest,grass \
  --repeats 3 --extra '&faunaAnim=400&faunaMatrices=100000' --out "$BASE/measurements/r3-unbounded.json" \
  > "$BASE/measurements/r3-unbounded.log" 2>&1
echo "R3u exit=$? $(date -Is)" >> "$BASE/measurements/heavy-status.txt"
echo "done $(date -Is)" >> "$BASE/measurements/heavy-status.txt"
