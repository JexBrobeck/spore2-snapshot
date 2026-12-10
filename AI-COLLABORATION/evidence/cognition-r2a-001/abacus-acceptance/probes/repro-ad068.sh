#!/bin/sh
# AD-D068 reproduction driver — R2a independent acceptance review.
#   NODE_EXE=<node> R2A_ROOT=<clean checkout at c10076ad> sh repro-ad068.sh <workdir>
# Read-only on the checkout: the submitted runner is executed from its own disposable copy; this
# driver writes only into <workdir>.
set -u
NODE="${NODE_EXE:-node}"
ROOT="${R2A_ROOT:?set R2A_ROOT to a clean checkout at c10076ad}"
WORK="${1:?give a work directory}"
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$WORK"
LOG="$WORK/ad068-repro.log"
: > "$LOG"
say() { echo "$@" | tee -a "$LOG"; }

say "== runtime identity"
"$NODE" -e 'console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,v8:process.versions.v8}))' | tee -a "$LOG"
say "== checkout identity"
(cd "$ROOT" && echo "HEAD=$(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)") | tee -a "$LOG"
say "== submitted module hashes"
"$NODE" -e '
const c=require("crypto"),fs=require("fs"),p=require("path");
const root=process.argv[1];
for (const f of ["spec.js","env.js","deliver.js","controllers.js","score.js","leakage.js","plants.js","manifest-r2a.js","verify.js"]) {
  const b=fs.readFileSync(p.join(root,"research","cognition-r2a-001","lib",f));
  console.log(f+" "+c.createHash("sha256").update(b).digest("hex"));
}
for (const f of ["harness.js","run-r2a.js","t_r2a_01_task.js","t_r2a_02_controls.js","t_r2a_03_leakage.js","t_r2a_04_evidence.js","verify-evidence.js"]) {
  const b=fs.readFileSync(p.join(root,"research","cognition-r2a-001","tests",f));
  console.log("tests/"+f+" "+c.createHash("sha256").update(b).digest("hex"));
}' "$ROOT" | tee -a "$LOG"
say "== A00 dependency hashes (must equal the pinned de7ba31e values)"
"$NODE" -e '
const c=require("crypto"),fs=require("fs"),p=require("path");
const root=process.argv[1];
for (const f of ["registry.js","layout.js","evaluator.js","observation.js","provenance.js"]) {
  const b=fs.readFileSync(p.join(root,"research","cognition-a00-001","lib",f));
  console.log(f+" "+c.createHash("sha256").update(b).digest("hex"));
}
const b=fs.readFileSync(p.join(root,"research","cognition-a00-001","tests","plant-source.js"));
console.log("plant-source.js "+c.createHash("sha256").update(b).digest("hex"));' "$ROOT" | tee -a "$LOG"

say "== gate run 1 (submitted runner, no publish)"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/run-r2a.js > "$WORK/run1.json" 2> "$WORK/run1.err" )
say "run1 exit=$?"
tail -n 30 "$WORK/run1.json" >> "$LOG"

say "== gate run 2 with a kept execution copy (per-gate metrics)"
( cd "$ROOT" && R2A_KEEP_EXEC=1 "$NODE" research/cognition-r2a-001/tests/run-r2a.js > "$WORK/run2.json" 2> "$WORK/run2.err" )
say "run2 exit=$?"
RUNROOT=$(sed -n 's/^run kept at \(.*\);.*/\1/p' "$WORK/run2.err")
say "run root: $RUNROOT"
if [ -n "$RUNROOT" ]; then
  for f in "$RUNROOT"/results/r2a-*.json; do
    "$NODE" -e 'const g=require(process.argv[1]);console.log(g.gate,g.status,"subcases="+g.subcases,"failures="+g.failures.length,"metrics="+JSON.stringify(g.metrics));' "$f" | tee -a "$LOG"
  done
fi

say "== publish into a fresh directory and verify on the read side"
PKT="$WORK/packet"
rm -rf "$PKT"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/run-r2a.js --publish "$PKT" > "$WORK/publish.json" 2> "$WORK/publish.err" )
say "publish exit=$?"
( cd "$ROOT" && "$NODE" research/cognition-r2a-001/tests/verify-evidence.js "$PKT" > "$WORK/verify.json" 2> "$WORK/verify.err" )
say "verify exit=$?"
cat "$WORK/verify.json" | tee -a "$LOG"

say "== independent acceptance probe (15 rows)"
( cd "$ROOT" && A00_ROOT="$ROOT" R2A_PACKET="$PKT" "$NODE" "$HERE/ad068-probes.js" > "$WORK/ad068-probes.json" 2> "$WORK/ad068-probes.err" )
say "probe exit=$?"
"$NODE" -e 'const r=require(process.argv[1]);console.log("status="+r.status+" "+JSON.stringify(r.summary));for(const x of r.rows)console.log((x.pass?"PASS":"FAIL")+" "+x.id);' "$WORK/ad068-probes.json" | tee -a "$LOG"

say "== fresh packet vs committed packet (timestamp and branch fields excluded from the claim)"
COMMITTED=$(cd "$ROOT" && git rev-parse 9bd6b2bd:AI-COLLABORATION/evidence/cognition-r2a-001/results 2>/dev/null || echo none)
say "committed results tree: $COMMITTED"
say "done"
