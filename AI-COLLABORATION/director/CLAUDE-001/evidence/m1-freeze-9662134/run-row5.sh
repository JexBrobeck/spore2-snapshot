#!/bin/bash
# P-M1 r2 rows 5a then 5b on the qualified host; worktree /tmp/wt9662 at 9662134; each run kept; no reruns.
N=/home/claude/tools/n24/node_modules/node/bin/node
export NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules CHROME_PATH=/usr/bin/google-chrome CHROME_ARGS=--no-sandbox
R=$(cd "$(dirname "$0")" && pwd); cd /tmp/wt9662
{ echo "date $(date -u +%FT%TZ)"; echo "worktree $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)"; echo "node $($N -v) sha256 $(sha256sum $N | cut -d' ' -f1)"; echo "chrome $(/usr/bin/google-chrome --version 2>/dev/null)"; echo "playwright $(node -e "console.log(require('/opt/npm-tools/node_modules/playwright/package.json').version)" 2>/dev/null || $N -e "console.log(require('playwright/package.json').version)")"; uname -a; } > $R/env.txt
for w in 1400 400; do
  W=$w H=850 $N tests/serve.js $R/row5a/v_m1_longwatch.js > $R/row5a/w$w.log 2>&1; echo "5a w$w exit $?" >> $R/exits.txt
  PLANT=rng W=$w H=850 $N tests/serve.js $R/row5a/v_m1_longwatch.js > $R/row5a/w$w-plant-rng.log 2>&1; echo "5a w$w plant-rng exit $?" >> $R/exits.txt
done
for w in 1400 400; do
  W=$w H=850 $N tests/serve.js $R/row5b/v_m1_bwsave.js > $R/row5b/w$w.log 2>&1; echo "5b w$w exit $?" >> $R/exits.txt
done
echo done >> $R/exits.txt
