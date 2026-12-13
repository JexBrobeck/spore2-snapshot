#!/bin/bash
# P-M1 r4 counted run on the qualified Linux host; adapted from freebuff's run-pin.sh at 6083ac5 for this host only:
# Q is left unset (default ?nostart) as GPT-R81 ratified; node, paths and NODE_PATH are this host's.
set -u
WT="$1"; LABEL="$2"
N=/home/claude/tools/n24/node_modules/node/bin/node
export NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules CHROME_PATH=/usr/bin/google-chrome CHROME_ARGS=--no-sandbox
unset Q
D=/var/tmp/m1r4/$LABEL; P=/var/tmp/m1r4/probes
mkdir -p "$D"; cd "$WT" || exit 1
echo "pin $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l) host $(uname -sr) node $($N -v) chrome $(/usr/bin/google-chrome --version) start $(date -u +%FT%TZ)" > "$D/env.txt"
echo "Q unset (default ?nostart); viewports 400x850 and 1400x850; device scale 2 as tests/serve.js sets it; probe sha256:" >> "$D/env.txt"
(cd $P && sha256sum *.js) >> "$D/env.txt"
for w in 400 1400; do W=$w H=850 timeout 1500 $N tests/serve.js $P/v_m1_longwatch_r4.js > "$D/5a-w$w.log" 2>&1; echo "5a w$w exit $?" >> "$D/exits.txt"; done
for w in 400 1400; do W=$w H=850 timeout 1500 $N tests/serve.js $P/v_m1_bwsave_r4.js > "$D/5b-w$w.log" 2>&1; echo "5b w$w exit $?" >> "$D/exits.txt"; done
for w in 400 1400; do
  W=$w H=850 PLANT=rng timeout 1500 $N tests/serve.js $P/v_m1_longwatch_r4.js > "$D/plant-rng-w$w.log" 2>&1; echo "plant rng w$w exit $?" >> "$D/exits.txt"
  W=$w H=850 PLANT=battle timeout 1500 $N tests/serve.js $P/v_m1_longwatch_r4.js > "$D/plant-battle-w$w.log" 2>&1; echo "plant battle w$w exit $?" >> "$D/exits.txt"
done
for w in 400 1400; do W=$w H=850 timeout 300 $N tests/serve.js $P/v_m1_guardplant_r4.js > "$D/plant-guard-w$w.log" 2>&1; echo "plant guard w$w exit $?" >> "$D/exits.txt"; done
for w in 400 1400; do W=$w H=850 timeout 600 $N tests/serve.js tests/v_continue.js > "$D/row11-continue-w$w.log" 2>&1; echo "row11 continue w$w exit $?" >> "$D/exits.txt"; done
for A in 61b09cd 3e7be7b; do
  AW=/tmp/ux-$A
  ( cd "$AW" && W=400 H=850 IN=tests/fixtures/realms.s2w.txt OUT="$D/a-$A.txt" timeout 600 $N tests/serve.js $P/v_xchain_r4.js ) > "$D/a-$A.log" 2>&1; echo "a-$A exit $?" >> "$D/exits.txt"
  ( IN="$D/a-$A.txt" OUT="$D/b-$A.txt" W=400 H=850 timeout 600 $N tests/serve.js $P/v_xchain_r4.js ) > "$D/b-$A.log" 2>&1; echo "b-$A exit $?" >> "$D/exits.txt"
  ( cd "$AW" && W=400 H=850 IN="$D/b-$A.txt" OUT="$D/c-$A.txt" timeout 600 $N tests/serve.js $P/v_xchain_r4.js ) > "$D/c-$A.log" 2>&1; echo "c-$A exit $?" >> "$D/exits.txt"
  ok=1
  for k in a b c; do
    grep -q "^PASS boot settled and the store was empty" "$D/$k-$A.log" || ok=0
    [ -f "$D/$k-$A.txt" ] || ok=0
    grep -q "exit 0" <<< "$(grep "^$k-$A exit" "$D/exits.txt")" || ok=0
  done
  if [ "$ok" = 1 ]; then echo "chain $A counts: every link exited 0 with its guard passing" >> "$D/exits.txt"; else echo "chain $A does not count: a link failed or wrote no OUT" >> "$D/exits.txt"; fi
done
echo "end $(date -u +%FT%TZ) dirty=$(git status --porcelain | wc -l)" >> "$D/env.txt"; echo done >> "$D/exits.txt"
