#!/bin/sh
# A00-F06 runner verdict integrity — reproducible probe set.
# Usage: sh repro.sh <pinned-worktree> <scratch-base>
# Never modifies the pinned worktree: every mutation happens in a copy.
set -u
SRC=${1:-.}
BASE=${2:-.}
NODE_EXE=${NODE_EXE:-node}

fresh() { d="$BASE/$1"; rm -rf "$d"; cp -a "$SRC" "$d"; printf '%s' "$d"; }

echo "== 1. exit 0 with a failing result record"
D=$(fresh f06a)
python - "$D" <<'PY'
import sys
p=sys.argv[1]+'/research/cognition-a00-001/tests/t_a00_05_reuse.js'
s=open(p,encoding='utf8').read()
s=s.replace("finish(state, outPath('a00-05.json'));",
 "const out={...state,status:'FAIL',failures:[{group:'x',label:'injected',code:'COG-A00-INJ',message:'injected failure'}],finishedAt:new Date().toISOString()};\n"
 "require('fs').writeFileSync(outPath('a00-05.json'),JSON.stringify(out,null,2)+'\\n');\n"
 "console.log(JSON.stringify({gate:'A00-05',status:'FAIL',subcases:out.subcases,failures:1}));")
open(p,'w',encoding='utf8').write(s)
PY
( cd "$D" && "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js > run.out 2>&1; echo "runner exit=$?"; grep -E '"overall"' run.out; grep -A5 '"id": "05_reuse"' run.out | grep -E 'status|failures' )

echo "== 2. exit 7 from a gate"
D=$(fresh f06b)
python - "$D" <<'PY'
import sys
p=sys.argv[1]+'/research/cognition-a00-001/tests/t_a00_07_rng.js'
s=open(p,encoding='utf8').read()
s=s.replace("finish(state, outPath('a00-07.json'));","process.exitCode = 7;\nfinish(state, outPath('a00-07.json'));")
open(p,'w',encoding='utf8').write(s)
PY
( cd "$D" && "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js > run.out 2>&1; echo "runner exit=$?"; grep -E '"overall"' run.out; grep -A3 '"id": "07_rng"' run.out | grep -E 'status' )

echo "== 3. tampered artifact, no verifier"
D=$(fresh f06c)
( cd "$D" && "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js --publish pub >/dev/null 2>&1
  "$NODE_EXE" -e '
const fs=require("fs");
const j=JSON.parse(fs.readFileSync("pub/a00-03.json","utf8"));j.status="FAIL";j.failures=[{group:"x",code:"X",message:"injected"}];
fs.writeFileSync("pub/a00-03.json",JSON.stringify(j,null,2)+"\n");
fs.unlinkSync("pub/03_layout.stdout.log");
console.log("tampered a00-03.json and deleted 03_layout.stdout.log");
'
  echo "grep for a verifier of PUBLISHED.sha256:"; grep -rn "PUBLISHED" research/cognition-a00-001 --include=*.js | grep -v "^research/cognition-a00-001/results" | sed 's/^/  /' )

echo "== 4. reused publish destination"
( cd "$D" && echo '{"injected":true}' > pub/a00-11-fake.json
  "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js --publish pub >/dev/null 2>&1
  echo "runner exit=$?"
  "$NODE_EXE" -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("pub/a00-03.json","utf8"));console.log("a00-03 status after re-run:",j.status,"failures:",j.failures.length);'
  ls pub/a00-11-fake.json >/dev/null 2>&1 && echo "planted a00-11-fake.json survived"
  grep -c "a00-11-fake" pub/PUBLISHED.sha256 | sed 's/^/  listed in PUBLISHED.sha256: /' )

echo "== 5. incomplete source binding"
D=$(fresh f06d)
( cd "$D" && echo "// injected" >> research/cognition-a00-001/tests/t_a00_06_controls.js
  "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js > run.out 2>&1; echo "runner exit=$?"
  grep -E '"overall"|"runKind"' run.out
  "$NODE_EXE" -e 'const m=require("./research/cognition-a00-001/lib/manifest.js");console.log("SOURCES:",m.SOURCES.length,"| run-a00 bound:",m.SOURCES.some(s=>s.includes("run-a00")),"| tests/lib bound:",m.SOURCES.some(s=>s.endsWith("tests/lib.js")),"| any t_a00_ bound:",m.SOURCES.some(s=>/t_a00_/.test(s)));' )
