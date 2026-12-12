#!/bin/bash
# P-M1 r4 runner: rows 5a, 5b, 10, the guard plant, and r3's planted controls, at one pin.
# usage: run-pin.sh <pin-worktree> <label>
set -u
WT="$1"; LABEL="$2"
N='C:/Program Files/nodejs/node.exe'
export NODE_PATH=/c/Users/Brendan/AppData/Local/Temp/pw/node_modules
D="C:/Users/Brendan/AppData/Local/Temp/m1-r4/$LABEL"
P="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$D"
cd "$WT" || exit 1
echo "pin $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l) host $(uname -s) node $("$N" -v) date $(date -u +%FT%TZ)" > "$D/env.txt"
echo "Q=${Q-unset} viewports 400x850 and 1400x850 device scale 2 as tests/serve.js sets it" >> "$D/env.txt"

for w in 400 1400; do
  Q= W=$w H=850 timeout 1500 "$N" tests/serve.js "$P/v_m1_longwatch_r4.js" > "$D/5a-w$w.log" 2>&1
  echo "5a w$w exit $?" >> "$D/exits.txt"
done
for w in 400 1400; do
  Q= W=$w H=850 timeout 1500 "$N" tests/serve.js "$P/v_m1_bwsave_r4.js" > "$D/5b-w$w.log" 2>&1
  echo "5b w$w exit $?" >> "$D/exits.txt"
done

# r3's planted controls, both widths: PLANT=rng must fail on rng and the continuation, PLANT=battle on whole and world
for w in 400 1400; do
  Q= W=$w H=850 PLANT=rng timeout 1500 "$N" tests/serve.js "$P/v_m1_longwatch_r4.js" > "$D/plant-rng-w$w.log" 2>&1
  echo "plant rng w$w exit $?" >> "$D/exits.txt"
  Q= W=$w H=850 PLANT=battle timeout 1500 "$N" tests/serve.js "$P/v_m1_longwatch_r4.js" > "$D/plant-battle-w$w.log" 2>&1
  echo "plant battle w$w exit $?" >> "$D/exits.txt"
done

# the guard plant: a record in auto before the guard; the guard must fail and the run is kept
for w in 400 1400; do
  Q= W=$w H=850 timeout 300 "$N" tests/serve.js "$P/v_m1_guardplant_r4.js" > "$D/plant-guard-w$w.log" 2>&1
  echo "plant guard w$w exit $?" >> "$D/exits.txt"
done

# row 10: a chain counts only when every link exits 0 and every link's guard passed and every OUT file exists
for A in 61b09cd 3e7be7b; do
  AW="C:/Users/Brendan/AppData/Local/Temp/ux-$A"
  ( cd "$AW" && Q= W=400 H=850 IN=tests/fixtures/realms.s2w.txt OUT="$D/a-$A.txt" timeout 600 "$N" tests/serve.js "$P/v_xchain_r4.js" ) > "$D/a-$A.log" 2>&1; echo "a-$A exit $?" >> "$D/exits.txt"
  ( IN="$D/a-$A.txt" OUT="$D/b-$A.txt" Q= W=400 H=850 timeout 600 "$N" tests/serve.js "$P/v_xchain_r4.js" ) > "$D/b-$A.log" 2>&1; echo "b-$A exit $?" >> "$D/exits.txt"
  ( cd "$AW" && Q= W=400 H=850 IN="$D/b-$A.txt" OUT="$D/c-$A.txt" timeout 600 "$N" tests/serve.js "$P/v_xchain_r4.js" ) > "$D/c-$A.log" 2>&1; echo "c-$A exit $?" >> "$D/exits.txt"
  ok=1
  for k in a b c; do
    grep -q "^PASS boot settled and the store was empty" "$D/$k-$A.log" || ok=0
    [ -f "$D/$k-$A.txt" ] || ok=0
    grep -q "exit 0" <<< "$(grep "^$k-$A exit" "$D/exits.txt")" || ok=0
  done
  if [ "$ok" = 1 ]; then echo "chain $A counts: every link exited 0 with its guard passing" >> "$D/exits.txt"; else echo "chain $A does not count: a link failed or wrote no OUT" >> "$D/exits.txt"; fi
done
echo done >> "$D/exits.txt"
echo ALLDONE
