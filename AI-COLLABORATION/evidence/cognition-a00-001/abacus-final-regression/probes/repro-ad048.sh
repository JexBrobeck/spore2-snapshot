#!/bin/sh
# AD-D048 — R6, R7, R8 against the implementation pin, plus the production-brainRun R5 check.
# Usage: NODE_EXE=<node> sh repro-ad048.sh <pin-worktree> <scratch-base>
set -u
SRC=${1:-.}
BASE=${2:-.}
NODE_EXE=${NODE_EXE:-node}
mkdir -p "$BASE"
runner() { "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js "$@"; }

echo "== 0. baseline on an untouched CLEAN copy of the pin"
D="$BASE/ad048-base"; rm -rf "$D"; cp -a "$SRC" "$D"
( cd "$D" && echo "gitStatus: $(git status --porcelain | wc -l) dirty lines"
  runner > run.out 2> run.err; echo "runner exit=$?"
  grep -E '"overall"|"runKind"|"commit"|"execution"|"files"|"gates"|"subcases"|"runtimeQualified"|"accepted"' run.out | head -14
  echo "stdout sha256: $(sha256sum run.out | cut -d' ' -f1)" )

echo
echo "== 1. R6a — real child process, exit 0 with a failing gate record"
D="$BASE/ad048-r6"; rm -rf "$D"; cp -a "$SRC" "$D"
( cd "$D" && runner --regress-false-green; echo "runner exit=$?" )

echo
echo "== 1b. R6 — recursion guard (the child must not start the runner)"
( cd "$D" && A00_REGRESSION_DEPTH=1 "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js --regress-false-green; echo "recursive exit=$?" )

echo
echo "== 1c. R6 — the fault child never requires run-a00.js"
( cd "$SRC" && grep -c "run-a00" research/cognition-a00-001/tests/fixtures/false-green-child.js || echo "0 references" )

echo
echo "== 2. R6 — a real gate made to exit 0 with a failing record (the permanent regression's premise)"
D="$BASE/ad048-r6b"; rm -rf "$D"; cp -a "$SRC" "$D"
python - "$D" <<'PY'
import sys
p=sys.argv[1]+'/research/cognition-a00-001/tests/t_a00_05_reuse.js'
s=open(p,encoding='utf8').read()
old="finish(state, outPath('a00-05.json'));"
assert old in s
new=("const out={...state,status:'FAIL',failures:[{group:'x',label:'injected',code:'COG-A00-INJ',message:'injected failure'}],finishedAt:new Date().toISOString()};\n"
     "require('fs').writeFileSync(outPath('a00-05.json'),JSON.stringify(out,null,2)+'\\n');\n"
     "console.log(JSON.stringify({gate:'A00-05',status:'FAIL',subcases:out.subcases,failures:1}));")
open(p,'w',encoding='utf8').write(s.replace(old,new))
PY
( cd "$D" && runner > run.out 2> run.err; echo "runner exit=$?"; grep -E '"overall"' run.out; grep -A4 '"acceptance"' run.out | head -8 )

echo
echo "== 3. R7 — existing-packet verification (read-only)"
D="$BASE/ad048-r7"; rm -rf "$D"; cp -a "$SRC" "$D"
( cd "$D" && runner --publish pub > pub.out 2> pub.err; echo "publish exit=$?"; head -1 pub.out
  echo "-- R7d control: verify the untouched packet"
  "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js pub > v0.json 2>v0.err; echo "verify exit=$?"
  "$NODE_EXE" -e 'const r=require("./v0.json");console.log("ok:",r.ok,"declared:",r.declared,"actual:",r.actual,"changed:",r.changed.length,"missing:",r.missing.length,"unexpected:",r.unexpected.length,"manifestProblems:",r.manifestProblems.length,"lineEndingsNormalised:",r.lineEndingsNormalised.length)'
  echo "-- R7a tamper one artifact (raw bytes change, no line-ending effect)"
  "$NODE_EXE" -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("pub/a00-03.json","utf8"));j.status="FAIL";fs.writeFileSync("pub/a00-03.json",JSON.stringify(j,null,2)+"\n");'
  "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js pub > v1.json 2>&1; echo "verify exit=$?"
  "$NODE_EXE" -e 'const r=require("./v1.json");console.log("ok:",r.ok,"changed:",r.changed)'
  echo "-- R7b delete one log"
  cp -a pub pub2 2>/dev/null; rm -f pub/03_layout.stdout.log
  "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js pub > v2.json 2>&1; echo "verify exit=$?"
  "$NODE_EXE" -e 'const r=require("./v2.json");console.log("ok:",r.ok,"missing:",r.missing)'
  echo "-- R7c add an unlisted file"
  cp -a pub2/. pub/ 2>/dev/null; echo '{}' > pub/a00-99-planted.json
  "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js pub > v3.json 2>&1; echo "verify exit=$?"
  "$NODE_EXE" -e 'const r=require("./v3.json");console.log("ok:",r.ok,"unexpected:",r.unexpected)'
  echo "-- R7e line-ending distinction: CRLF-normalise a listed file, verify must say canonical, not raw"
  rm -f pub/a00-99-planted.json; cp -a pub2/. pub/ 2>/dev/null
  "$NODE_EXE" -e '
    const fs=require("fs");const f="pub/a00-04.json";
    const t=fs.readFileSync(f,"utf8").replace(/\r?\n/g,"\r\n");fs.writeFileSync(f,t);
    const c=require("crypto");const raw=fs.readFileSync(f);
    console.log("rewritten with CRLF; raw sha differs from canonical:", c.createHash("sha256").update(raw).digest("hex")!==c.createHash("sha256").update(Buffer.from(raw.toString("utf8").replace(/\r\n/g,"\n"),"utf8")).digest("hex"));'
  "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js pub > v4.json 2>&1; echo "verify exit=$?"
  "$NODE_EXE" -e 'const r=require("./v4.json");console.log("ok:",r.ok,"changed:",r.changed,"lineEndingsNormalised:",r.lineEndingsNormalised)'
  echo "-- R7f the original published packet at the publication pin, verified unmodified"
  git -C "$SRC" archive f581348a1ad9fe82b6783991f3dc8956a3dc8439 AI-COLLABORATION/evidence/cognition-a00-closure-002 2>/dev/null | tar -x -C . 2>/dev/null
  if [ -d AI-COLLABORATION/evidence/cognition-a00-closure-002 ]; then
    P=AI-COLLABORATION/evidence/cognition-a00-closure-002
    echo "files: $(find $P -type f | wc -l)"
    "$NODE_EXE" research/cognition-a00-001/tests/verify-evidence.js "$P" > v5.json 2>&1; echo "verify exit=$?"
    "$NODE_EXE" -e 'const r=require("./v5.json");console.log("ok:",r.ok,"declared:",r.declared,"actual:",r.actual,"changed:",r.changed,"missing:",r.missing,"unexpected:",r.unexpected,"manifestProblems:",r.manifestProblems.slice(0,4))'
  else echo "publication packet not present in the archive path"; fi )

echo
echo "== 4. R8 — full ten-gate execution in the disposable export"
D="$BASE/ad048-r8"; rm -rf "$D"; cp -a "$SRC" "$D"
( cd "$D" && A00_KEEP_EXEC=1 runner > run.out 2> run.err; echo "runner exit=$?"
  grep -E '"overall"|"runKind"|"execution"|"files"|"copyVerifiedBefore"|"copyVerifiedAfter"|"gates"|"subcases"' run.out
  echo "-- what the runner reports about the copy"
  "$NODE_EXE" -e '
    const fs=require("fs");
    const keep=fs.readFileSync("run.err","utf8").match(/execution copy at (.+)/);
    const runRoot=fs.readFileSync("run.err","utf8").match(/run kept at (.+)/);
    const out=runRoot?runRoot[1].trim():"";
    const m=JSON.parse(fs.readFileSync(out+"/results/manifest.json","utf8"));
    console.log("execution:",JSON.stringify(m.execution.mode),"gitPresent:",m.execution.gitPresent,"files:",m.execution.files);
    console.log("bytesFrom:",m.execution.bytesFrom);
    console.log("receiptSha256:",m.execution.receiptSha256);
    console.log("verifiedAfter:",m.execution.verifiedAfter,"sourcesUnchanged:",m.sourcesUnchanged,"evidenceUnchanged:",m.evidenceUnchanged);
    console.log("pinned ids recorded:",Object.keys(m.execution.pinnedObjectIds).length);
    console.log("steps:",m.steps.length,"gates:",m.gates,"subcases:",m.subcases);
    console.log("step ids:",m.steps.map(s=>s.id+"("+s.exitCode+")").join(" "));
    console.log("gate identities:",m.steps.map(s=>s.gate&&s.gate.gate).join(" "));
    console.log("assertion inventory sizes:",m.steps.map(s=>s.assertionInventory.length).join(" "));
    console.log("runKind:",m.runKind,"commit:",m.commit,"runtimeQualified:",m.runtimeQualified);
    console.log("runtimeReasons:",JSON.stringify(m.runtimeQualification.reasons));
    console.log("sources recorded:",m.sources.length);
    if(keep)console.log("executionCopy:",keep[1].trim());
  ' )

echo
echo "== 4b. R8 — does recordStep resolve reads from the copy or the checkout?"
( cd "$SRC" && grep -n "cwd: root" research/cognition-a00-001/tests/run-a00.js; echo "---"; grep -n "A00_EXEC_ROOT\|A00_SOURCE_ROOT" research/cognition-a00-001/tests/run-a00.js research/cognition-a00-001/tests/lib.js research/cognition-a00-001/lib/*.js | head -20 )

echo
echo "== 4c. R8 — execute one gate DIRECTLY from a no-.git export, cwd = the export"
D="$BASE/ad048-r8c"; rm -rf "$D"; mkdir -p "$D"
( cd "$SRC" && git show 1bf9f90690c52acaaff231ed472aaa2c6a53e00c:research/cognition-a00-001/lib/manifest.js > /dev/null 2>&1
  for f in $(git ls-tree -r --name-only 1bf9f906 | grep -E '^(research/cognition-a00-001|research/cognition-001/lib|sim\.js|persons\.js|loop\.js)'); do
    mkdir -p "$D/$(dirname $f)"; git show 1bf9f906:"$f" > "$D/$f"; done )
( cd "$D" && echo "git present: $( [ -d .git ] && echo yes || echo no )"
  mkdir -p out
  A00_OUT="$PWD/out" "$NODE_EXE" research/cognition-a00-001/tests/t_a00_03_layout.js > out.log 2> out.err; echo "t_a00_03 from the export: exit=$?"
  head -c 200 out.log; echo; head -c 300 out.err )

echo
echo "== 5. R5 — the candidate-to-PRODUCTION signed-zero output check"
( cd "$SRC" && "$NODE_EXE" -e '
const path=require("path");const ROOT=process.cwd();
const R=p=>require(path.join(ROOT,"research","cognition-a00-001",p));
const {getKind}=R("lib/registry.js");const {offsets}=R("lib/layout.js");const {evaluate}=R("lib/evaluator.js");
const {makeOracles}=R("lib/oracle.js");const k=getKind("B0-8");const o=offsets(k.H);
const p=new Float64Array(k.parameterCount);p[o.BO]=-0;for(let h=0;h<k.H;h++)p[o.HO+h]=-0;
const v=new Float64Array(14);
const ours=evaluate("B0-8",p,null,v,{A:8,integrity:new Float64Array(8).fill(1)}).outputs;
const prod=makeOracles().run(p,v,8);
const out={candidate:{turn:String(ours[0]),isMinusZero:Object.is(ours[0],-0)}};
for(const fn of Object.keys(prod))out[fn]={turn:String(prod[fn][0]),isMinusZero:Object.is(prod[fn][0],-0),thrust:prod[fn][1]};
out.absDiff=Math.abs(ours[0]-prod[Object.keys(prod)[0]][0]);
out.toleranceBlind=Math.abs(0-(-0))===0;
console.log(JSON.stringify(out,null,1));' )
