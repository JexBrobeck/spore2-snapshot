#!/bin/sh
# AD-D054 reproduction driver.
#   NODE_EXE=<path to node> REPO=<spore2 checkout> sh repro-ad054.sh <impl-pin> <publication-pin> <scratch-base>
# The probes run in their own clean worktree (SCRATCH, default <scratch-base>/ad054probe),
# because writing a probe file into the baseline worktree makes the runner refuse a dirty tree.
set -u
NODE="${NODE_EXE:-node}"
PIN="${1:?implementation pin}"
PUB="${2:?publication pin}"
BASE="${3:?scratch base}"
REPO="${REPO:-C:/Users/Brendan/.abacusai-bot/session-home/spore2}"
SCRATCH="${SCRATCH:-$BASE/ad054probe}"
OUT="${OUT:-ad054-repro.log}"
: > "$OUT"
say() { echo "$@" >> "$OUT"; }
HERE=$(cd "$(dirname "$0")" && pwd)

say "== runtime identity"
"$NODE" -e 'console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch}))' >> "$OUT"

say "== baseline ten-gate run on the implementation pin"
W="$BASE/ad054clean"
rm -rf "$W"
(cd "$REPO" && git worktree add -q -f --detach "$W" "$PIN") || say "worktree add failed"
(cd "$W" && git checkout -q -B ad054clean)
(cd "$W" && echo "head=$(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)" >> "$OUT")
(cd "$W" && "$NODE" research/cognition-a00-001/tests/run-a00.js 2>&1 | tail -20 >> "$OUT")

say "== publish and summarise the manifest"
rm -rf "$BASE/ad054pub"
(cd "$W" && "$NODE" research/cognition-a00-001/tests/run-a00.js --publish "$BASE/ad054pub" 2>&1 | head -3 >> "$OUT")
"$NODE" -e '
const fs=require("fs"),path=require("path");const d=process.argv[1];
const m=JSON.parse(fs.readFileSync(path.join(d,"manifest.json"),"utf8"));
console.log(JSON.stringify({runKind:m.runKind,commit:m.commit,execution:m.execution.mode,gitPresent:m.execution.gitPresent,files:m.execution.files,bytesFrom:m.execution.bytesFrom,receipt:m.execution.receiptSha256,copyVerifiedBefore:m.execution.copyVerifiedBefore,copyVerifiedAfter:m.execution.copyVerifiedAfter,sourcesUnchanged:m.sourcesUnchanged,evidenceUnchanged:m.evidenceUnchanged,pinned:Object.keys(m.execution.pinnedObjectIds).length,sources:m.sources.length,gates:m.gates,subcases:m.subcases,acceptance:m.acceptance,identities:m.steps.map(s=>s.gate.gate),inventory:m.steps.map(s=>s.assertionInventory.length),exits:m.steps.map(s=>s.exitCode),runtimeQualified:m.runtimeQualified},null,1));' "$BASE/ad054pub" >> "$OUT"

say "== published packet verified unmodified"
P="$BASE/ad054pub2"
rm -rf "$P"
(cd "$REPO" && git worktree add -q -f --detach "$P" "$PUB") || say "worktree add failed"
(cd "$P" && "$NODE" research/cognition-a00-001/tests/verify-evidence.js AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/results > "$BASE/v54.json" 2>&1; echo "verify exit=$?" >> "$OUT")
"$NODE" -e 'const r=require(process.argv[1]);console.log(JSON.stringify({ok:r.ok,declared:r.declared,actual:r.actual,changed:r.changed,missing:r.missing,unexpected:r.unexpected,lineEndingsNormalised:r.lineEndingsNormalised,manifestProblems:r.manifestProblems},null,1))' "$BASE/v54.json" >> "$OUT"

say "== D-1..D-6 probes (own clean worktree)"
rm -rf "$SCRATCH"
(cd "$REPO" && git worktree add -q -f --detach "$SCRATCH" "$PIN") || say "worktree add failed"
cp "$HERE/ad054-probes.js" "$HERE/a09matrix.js" "$SCRATCH/"
(cd "$SCRATCH" && "$NODE" ad054-probes.js > ad054-probes.json 2> ad054-probes.err; echo "probe exit=$?" >> "$OUT")
"$NODE" -e '
const r=require(process.argv[1]);
console.log(JSON.stringify({D1_allFromEvaluator:r.D1.allFromEvaluator,D2_originalMatchesEvaluator:r.D2.originalDigestEqualsRealEvaluator,D2_noopZeroEdit:r.D2.noopIsZeroEdit,D3:r.D3,D5_onA00_06Battery:r.D5.onA00_06Battery,D6:r.D6},null,1));' "$SCRATCH/ad054-probes.json" >> "$OUT"

say "== A00-09 detection matrix"
(cd "$SCRATCH" && "$NODE" a09matrix.js > a09matrix.json 2> a09matrix.err; echo "matrix exit=$?" >> "$OUT")
"$NODE" -e 'const r=require(process.argv[1]);for(const [k,v] of Object.entries(r))console.log("  "+k.padEnd(15)+" expect "+v.expect.padEnd(8)+" mismatch "+v.mismatches+"/"+v.of+" reason: "+v.reason+" meetsExpect: "+v.meetsExpect);' "$SCRATCH/a09matrix.json" >> "$OUT"

say "done"
