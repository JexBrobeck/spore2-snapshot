#!/bin/bash
# P-M1 r3 (DIR-D388): one corrected 5a run set (clean, PLANT=rng, PLANT=battle at 1400 and 400), then 5b at both widths. No reruns.
N=/home/claude/tools/n24/node_modules/node/bin/node
export NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules CHROME_PATH=/usr/bin/google-chrome CHROME_ARGS=--no-sandbox
R=$(cd "$(dirname "$0")" && pwd); cd /tmp/wt9662
{ echo "date $(date -u +%FT%TZ)"; echo "worktree $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)"; echo "node $($N -v) sha256 $(sha256sum $N | cut -d' ' -f1)"; echo "chrome $(/usr/bin/google-chrome --version 2>/dev/null)"; uname -a; } > $R/env-r3.txt
for w in 1400 400; do for pl in clean rng battle; do
  P=$pl; [ $pl = clean ] && P=
  PLANT=$P W=$w H=850 $N tests/serve.js $R/row5a/v_m1_longwatch_r3.js > $R/row5a/r3-w$w-$pl.log 2>&1; echo "5a-r3 w$w $pl exit $?" >> $R/exits-r3.txt
done; done
for w in 1400 400; do
  W=$w H=850 $N tests/serve.js $R/row5b/v_m1_bwsave.js > $R/row5b/w$w.log 2>&1; echo "5b w$w exit $?" >> $R/exits-r3.txt
done
echo done >> $R/exits-r3.txt
