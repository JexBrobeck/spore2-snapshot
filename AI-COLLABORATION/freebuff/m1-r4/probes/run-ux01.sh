#!/bin/bash
# UX01 probes on the rebuilt next/build-2 merge (6621dcb into next/build-2). One run each, failures kept.
set -u
WT="C:/Users/Brendan/AppData/Local/Temp/ux-b2r"
N='C:/Program Files/nodejs/node.exe'
export NODE_PATH=/c/Users/Brendan/AppData/Local/Temp/pw/node_modules
D="C:/Users/Brendan/AppData/Local/Temp/m1-r4/ux01-b2r"
mkdir -p "$D"
cd "$WT" || exit 1
echo "pin $(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l) host windows $(uname -s) node $("$N" -v) date $(date -u +%FT%TZ)" > "$D/env.txt"
run() { local name="$1" w="$2" h="$3"; W=$w H=$h timeout 900 "$N" tests/serve.js "tests/$name.js" > "$D/$name-$w""x$h.log" 2>&1; echo "$name ${w}x${h} exit $?" >> "$D/exits.txt"; }
run v_ux01_f3_viewfill 430 932
run v_ux01_f6_f7 430 932
run v_ux01_f5_short_stage 932 430
run v_ux01_short_stage_integration 932 430
run v_continue 430 932
echo done >> "$D/exits.txt"
echo ALLDONE
