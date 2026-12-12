#!/bin/bash
# P-M1 r3 row 10: chain-r2 method (DIR-D153) unchanged, new build = 9662134. Chains A -> 9662134 -> A for A in 61b09cd, 3e7be7b. No reruns.
N=/home/claude/tools/n24/node_modules/node/bin/node
export NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules CHROME_PATH=/usr/bin/google-chrome CHROME_ARGS=--no-sandbox
D=$(cd "$(dirname "$0")" && pwd); P=$D/v_xchain.js
{ echo "date $(date -u +%FT%TZ)"; for w in /tmp/wt-61b09cd /tmp/wt-3e7be7b /tmp/wt9662; do echo "$w $(git -C $w rev-parse HEAD) dirty=$(git -C $w status --porcelain | wc -l)"; done; echo "node $($N -v) sha256 $(sha256sum $N | cut -d' ' -f1)"; } > $D/env.txt
for A in 61b09cd 3e7be7b; do
  (cd /tmp/wt-$A && IN=realms.s2w.txt OUT=$D/a-$A.txt $N tests/serve.js $P) > $D/a-$A.log 2>&1; echo "a-$A exit $?" >> $D/exits.txt
  (cd /tmp/wt9662 && IN=$D/a-$A.txt OUT=$D/b-$A.txt $N tests/serve.js $P) > $D/b-$A.log 2>&1; echo "b-$A exit $?" >> $D/exits.txt
  (cd /tmp/wt-$A && IN=$D/b-$A.txt OUT=$D/c-$A.txt $N tests/serve.js $P) > $D/c-$A.log 2>&1; echo "c-$A exit $?" >> $D/exits.txt
  $N -e "
const fs=require('fs'),d='$D',A='$A',L=['a','b','c'].map(k=>JSON.parse(fs.readFileSync(d+'/'+k+'-'+A+'.txt.id.json','utf8')));
const all=(f)=>L.every(x=>x[f]===L[0][f]);
fs.appendFileSync(d+'/chain-summary.jsonl',JSON.stringify({chain:A+' -> 9662134 -> '+A,live:[...new Set(L.map(x=>x.liveHash))],opened:[...new Set(L.map(x=>x.inHash))],liveIdentical:all('liveHash'),openedIdentical:all('inHash'),settingsIdentical:all('settings'),year:L.map(x=>x.year),step:L.map(x=>x.step)})+'\n');" >> $D/exits.txt 2>&1
done
echo done >> $D/exits.txt
