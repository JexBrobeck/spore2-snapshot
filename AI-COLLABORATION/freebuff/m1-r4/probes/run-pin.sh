#!/bin/bash
# P-M1 r4 Windows runner: row 5a, 5b, 10 at one pin. Adapted probes live in this folder.
# usage: run-pin.sh <pin-worktree> <label>
set -u
WT="$1"; LABEL="$2"
N='C:/Program Files/nodejs/node.exe'
export NODE_PATH=/c/Users/Brendan/AppData/Local/Temp/pw/node_modules
D="C:/Users/Brendan/AppData/Local/Temp/m1-r4/$LABEL"
P=/c/Users/Brendan/AppData/Local/Temp/m1-r4
mkdir -p "$D"
cd "$WT" || exit 1
echo "pin $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l) host windows $(uname -s) node $("$N" -v) date $(date -u +%FT%TZ)" > "$D/env.txt"

for w in 400 1400; do
  echo "--- 5a $w ---"
  Q= W=$w H=850 timeout 1500 "$N" tests/serve.js $P/v_m1_longwatch_r4.js > "$D/5a-w$w.log" 2>&1
  echo "5a w$w exit $?" >> "$D/exits.txt"
done

for w in 400 1400; do
  echo "--- 5b $w ---"
  Q= W=$w H=850 timeout 1500 "$N" tests/serve.js $P/v_m1_bwsave_r4.js > "$D/5b-w$w.log" 2>&1
  echo "5b w$w exit $?" >> "$D/exits.txt"
done

for A in 61b09cd 3e7be7b; do
  AW="C:/Users/Brendan/AppData/Local/Temp/ux-$A"
  ( cd "$AW" && Q= W=400 H=850 IN=tests/fixtures/realms.s2w.txt OUT="$D/a-$A.txt" timeout 600 "$N" tests/serve.js $P/v_xchain_r4.js ) > "$D/a-$A.log" 2>&1; echo "a-$A exit $?" >> "$D/exits.txt"
  ( IN="$D/a-$A.txt" OUT="$D/b-$A.txt" Q= W=400 H=850 timeout 600 "$N" tests/serve.js $P/v_xchain_r4.js ) > "$D/b-$A.log" 2>&1; echo "b-$A exit $?" >> "$D/exits.txt"
  ( cd "$AW" && Q= W=400 H=850 IN="$D/b-$A.txt" OUT="$D/c-$A.txt" timeout 600 "$N" tests/serve.js $P/v_xchain_r4.js ) > "$D/c-$A.log" 2>&1; echo "c-$A exit $?" >> "$D/exits.txt"
done
echo done >> "$D/exits.txt"
echo ALLDONE
