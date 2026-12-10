#!/bin/sh
# AD-D072 reproduction driver — R2a final delta regression subset.
#   NODE_EXE=<node> DELTA_ROOT=<checkout at the successor pin> sh repro-ad072.sh <workdir>
# Read-only on the checkout. Writes only into <workdir>.
set -u
NODE="${NODE_EXE:-node}"
ROOT="${DELTA_ROOT:?set DELTA_ROOT to a clean checkout at the relayed successor pin}"
WORK="${1:?give a work directory}"
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$WORK"
LOG="$WORK/ad072-repro.log"
: > "$LOG"
say() { echo "$@" | tee -a "$LOG"; }

say "== runtime identity"
"$NODE" -e 'console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch}))' | tee -a "$LOG"

say "== checkout identity (must be clean and equal to the relayed pin)"
( cd "$ROOT" && echo "HEAD=$(git rev-parse HEAD)" && echo "dirty=$(git status --porcelain | wc -l)" && echo "base=$(git rev-parse HEAD^)" ) | tee -a "$LOG"

say "== module hashes of the four corrected surfaces"
"$NODE" -e '
const c=require("crypto"),fs=require("fs"),p=require("path");
const root=process.argv[1];
for (const f of ["score.js","controllers.js","deliver.js","spec.js"]) {
  const b=fs.readFileSync(p.join(root,"research","cognition-r2a-001","lib",f));
  console.log(f+" "+c.createHash("sha256").update(b).digest("hex"));
}' "$ROOT" | tee -a "$LOG"

say "== P-1..P-4 the submitted runner, unmodified"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/run-r2a.js > "$WORK/run.json" 2> "$WORK/run.err" )
say "runner exit=$?"
tail -n 25 "$WORK/run.json" >> "$LOG"

say "== P-4/P-5 per-gate metrics and detector behaviour"
( cd "$ROOT" && R2A_KEEP_EXEC=1 "$NODE" research/cognition-r2a-001/tests/run-r2a.js > "$WORK/run2.json" 2> "$WORK/run2.err" )
RUNROOT=$(sed -n 's/^run kept at \(.*\);.*/\1/p' "$WORK/run2.err")
say "run root: $RUNROOT"
if [ -n "$RUNROOT" ]; then
  for f in "$RUNROOT"/results/r2a-*.json; do
    "$NODE" -e 'const g=require(process.argv[1]);console.log(g.gate,g.status,"subcases="+g.subcases,"failures="+g.failures.length,"metrics="+JSON.stringify(g.metrics));' "$f" | tee -a "$LOG"
  done
fi

say "== P-8 publish and verify on the read side"
PKT="$WORK/packet"
rm -rf "$PKT"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/run-r2a.js --publish "$PKT" > "$WORK/publish.json" 2> "$WORK/publish.err" )
say "publish exit=$?"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/verify-evidence.js "$PKT" > "$WORK/verify.json" 2> "$WORK/verify.err" )
say "verify exit=$?"
cat "$WORK/verify.json" | tee -a "$LOG"

say "== C1..C4 the four-item subset"
( cd "$ROOT" && A00_ROOT="$ROOT" "$NODE" "$HERE/ad072-subset.js" > "$WORK/ad072-subset.json" 2> "$WORK/ad072-subset.err" )
say "subset exit=$?"
"$NODE" -e 'const r=require(process.argv[1]);console.log("status="+r.status+" "+JSON.stringify(r.summary));for(const i of r.items)console.log((i.pass?"PASS":"FAIL")+" "+i.id+" "+i.correction);' "$WORK/ad072-subset.json" | tee -a "$LOG"

say "== P-9 the fifteen accepted rows, re-run as a regression"
( cd "$ROOT" && A00_ROOT="$ROOT" R2A_PACKET="$PKT" "$NODE" "$HERE/ad068-probes.js" > "$WORK/ad068-probes.json" 2> "$WORK/ad068-probes.err" )
say "probe exit=$?"
"$NODE" -e 'const r=require(process.argv[1]);console.log("status="+r.status+" "+JSON.stringify(r.summary));' "$WORK/ad068-probes.json" | tee -a "$LOG"

say "== P-6 accepted A00 sources versus de7ba31e"
( cd "$ROOT" && for f in research/cognition-a00-001/lib/registry.js research/cognition-a00-001/lib/layout.js research/cognition-a00-001/lib/evaluator.js research/cognition-a00-001/lib/observation.js research/cognition-a00-001/lib/provenance.js research/cognition-a00-001/tests/plant-source.js sim.js closeup.js persons.js; do
    a=$(git rev-parse "de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8:$f" 2>/dev/null || echo unavailable)
    b=$(git rev-parse "HEAD:$f" 2>/dev/null || echo unavailable)
    if [ "$a" = "$b" ]; then echo "SAME $f"; else echo "CHANGED $f $a -> $b"; fi
  done ) | tee -a "$LOG"

say "done"
