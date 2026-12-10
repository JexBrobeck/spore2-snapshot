#!/bin/sh
# AD-D063 reproduction driver — R2a independent analytical controls.
#   NODE_EXE=<node> A00_ROOT=<spore2 checkout at the pinned commit> sh repro-ad063.sh [outfile]
# Read-only: the probe imports the accepted A00 modules and writes nothing into the repository.
set -u
NODE="${NODE_EXE:-node}"
ROOT="${A00_ROOT:?set A00_ROOT to the pinned spore2 checkout}"
OUT="${1:-ad063-probes.json}"
HERE=$(cd "$(dirname "$0")" && pwd)
: > "$OUT.log"
say() { echo "$@" >> "$OUT.log"; }

say "== runtime identity"
"$NODE" -e 'console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch}))' >> "$OUT.log"
say "== checkout identity"
(cd "$ROOT" && echo "HEAD=$(git rev-parse HEAD) dirty=$(git status --porcelain | wc -l)" >> "$OUT.log") 2>/dev/null || say "not a git checkout"
say "== accepted A00 module hashes"
"$NODE" -e '
const c=require("crypto"),fs=require("fs"),p=require("path");
const root=process.argv[1];
for (const f of ["evaluator.js","layout.js","locus-rng.js","observation.js","registry.js"]) {
  const b=fs.readFileSync(p.join(root,"research","cognition-a00-001","lib",f));
  console.log(f+" "+c.createHash("sha256").update(b).digest("hex"));
}' "$ROOT" >> "$OUT.log"
say "== probe run"
A00_ROOT="$ROOT" "$NODE" "$HERE/ad063-probes.js" > "$OUT" 2> "$OUT.err"
say "probe exit=$?"
"$NODE" -e '
const r=require(process.argv[1]);
console.log("status="+r.status+" failed="+JSON.stringify(r.failed));
console.log("scoring allHold="+r.scoring.allHold+" negativesCaught="+r.scoring.negativesCaught);
console.log("contract rejections="+r.contract.rejections.length+" acceptances="+r.contract.acceptances.length);
console.log("policies="+JSON.stringify(r.policies.results));
console.log("currentVsComplete.historyIsReadable="+r.measured.currentVsComplete.historyIsReadable);
console.log("latch.connected.held="+r.measured.latch.connectedLatch.held+" decay.belowThreshold="+r.measured.latch.decayControl.belowThreshold);
console.log("width.maskedContractSeparatesWidths="+r.measured.widthContract.maskedContractSeparatesWidths);
console.log("stream.cursorFree="+r.leakage.stream.cursorFree);' "$OUT" >> "$OUT.log"
say "done"
