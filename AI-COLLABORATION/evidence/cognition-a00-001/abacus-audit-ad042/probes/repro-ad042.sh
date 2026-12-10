#!/bin/sh
# AD-D042 — A00 corrective acceptance, F06 runner-integrity probes against the NORMAL runner.
# Usage: NODE_EXE=<node> sh repro-ad042.sh <corrective-worktree> <scratch-base>
# Never modifies the corrective worktree: every mutation happens in a fresh copy.
set -u
SRC=${1:-.}
BASE=${2:-.}
NODE_EXE=${NODE_EXE:-node}
mkdir -p "$BASE"

fresh() { d="$BASE/$1"; rm -rf "$d"; cp -a "$SRC" "$d"; printf '%s' "$d"; }
runner() { "$NODE_EXE" research/cognition-a00-001/tests/run-a00.js "$@"; }

echo "== 0. baseline: the corrective runner on an untouched copy"
D=$(fresh ad042-base)
( cd "$D" && runner > run.out 2> run.err; echo "runner exit=$?"
  grep -E '"overall"|"gates"|"subcases"|"runKind"|"runtimeQualified"' run.out
  echo "stdout sha256: $(sha256sum run.out 2>/dev/null | cut -d' ' -f1)" )

echo
echo "== 1. exit 0 with a failing gate RECORD (the normal runner, no --fault-test)"
D=$(fresh ad042-a)
python - "$D" <<'PY'
import sys
p=sys.argv[1]+'/research/cognition-a00-001/tests/t_a00_05_reuse.js'
s=open(p,encoding='utf8').read()
old="finish(state, outPath('a00-05.json'));"
assert old in s, 'anchor not found'
new=("const out={...state,status:'FAIL',failures:[{group:'x',label:'injected',code:'COG-A00-INJ',message:'injected failure'}],finishedAt:new Date().toISOString()};\n"
     "require('fs').writeFileSync(outPath('a00-05.json'),JSON.stringify(out,null,2)+'\\n');\n"
     "console.log(JSON.stringify({gate:'A00-05',status:'FAIL',subcases:out.subcases,failures:1}));")
open(p,'w',encoding='utf8').write(s.replace(old,new))
PY
( cd "$D" && runner > run.out 2> run.err; echo "runner exit=$?"
  grep -E '"overall"' run.out
  grep -E '"acceptance"' -A6 run.out | head -10 )

echo
echo "== 2. exit 7 from a gate (control: the exit code path)"
D=$(fresh ad042-b)
python - "$D" <<'PY'
import sys
p=sys.argv[1]+'/research/cognition-a00-001/tests/t_a00_07_rng.js'
s=open(p,encoding='utf8').read()
old="finish(state, outPath('a00-07.json'));"
assert old in s
open(p,'w',encoding='utf8').write(s.replace(old,"process.exitCode = 7;\n"+old))
PY
( cd "$D" && runner > run.out 2> run.err; echo "runner exit=$?"; grep -E '"overall"' run.out )

echo
echo "== 3. non-empty publication destination"
D=$(fresh ad042-c)
mkdir -p "$D/pub" && echo '{"injected":true}' > "$D/pub/a00-11-fake.json"
( cd "$D" && runner --publish pub > run.out 2> run.err; echo "runner exit=$?"
  echo "stderr: $(head -1 run.err)"
  ls pub/a00-11-fake.json >/dev/null 2>&1 && echo "planted file survived" || echo "planted file gone"
  [ -f pub/PUBLISHED.sha256 ] && echo "PUBLISHED.sha256 written" || echo "no PUBLISHED.sha256 written" )

echo
echo "== 4. publication into a fresh directory, then tamper, then verify"
D=$(fresh ad042-d)
( cd "$D" && runner --publish pub > run.out 2> run.err; echo "publish exit=$?"
  head -1 run.out
  echo "inventory lines: $(wc -l < pub/PUBLISHED.sha256 2>/dev/null)"
  grep -c "PUBLISHED.sha256" pub/PUBLISHED.sha256 2>/dev/null | sed 's/^/self-reference lines: /'
  "$NODE_EXE" -e '
const fs=require("fs"),c=require("crypto"),path=require("path");
const dir="pub";
const lines=fs.readFileSync(path.join(dir,"PUBLISHED.sha256"),"utf8").trim().split("\n");
let bad=0,listed=[];
for(const l of lines){const [h,f]=l.split(/\s+/);listed.push(f);
  const actual=c.createHash("sha256").update(fs.readFileSync(path.join(dir,f))).digest("hex");
  if(actual!==h)bad++;}
const present=fs.readdirSync(dir).filter(f=>f!=="PUBLISHED.sha256");
const missing=listed.filter(f=>!present.includes(f));
const extra=present.filter(f=>!listed.includes(f));
console.log("listed:",listed.length,"bad hashes:",bad,"missing:",missing.length,"unlisted:",extra.length);
'
  echo "-- now tamper a published artifact and delete a log"
  "$NODE_EXE" -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("pub/a00-03.json","utf8"));j.status="FAIL";fs.writeFileSync("pub/a00-03.json",JSON.stringify(j,null,2)+"\n");fs.unlinkSync("pub/03_layout.stdout.log");console.log("tampered");'
  echo "-- does any normal-mode command detect it?"
  runner --publish-check pub; echo "publish-check exit=$?"
  runner > run2.out 2> run2.err; echo "plain re-run exit=$?"; grep -E '"overall"' run2.out
  "$NODE_EXE" -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("pub/a00-03.json","utf8"));console.log("pub/a00-03.json status after the plain re-run:",j.status);console.log("03_layout.stdout.log restored?",fs.existsSync("pub/03_layout.stdout.log"));'
)

echo
echo "== 5. source binding inventory"
( cd "$SRC" && "$NODE_EXE" -e '
const m=require("./research/cognition-a00-001/lib/manifest.js");
console.log("SOURCES:",m.SOURCES.length);
console.log("run-a00 bound:",m.SOURCES.includes("research/cognition-a00-001/tests/run-a00.js"));
console.log("tests/lib bound:",m.SOURCES.includes("research/cognition-a00-001/tests/lib.js"));
console.log("t_a00_* bound:",m.SOURCES.filter(s=>/t_a00_/.test(s)).length);
' )

echo
echo "== 6. does a normal run write into the source tree?"
D=$(fresh ad042-e)
( cd "$D" && find research/cognition-a00-001/results -type f 2>/dev/null | sort > before.txt
  runner > /dev/null 2>&1
  find research/cognition-a00-001/results -type f 2>/dev/null | sort > after.txt
  echo "files before: $(wc -l < before.txt), after: $(wc -l < after.txt)"
  diff before.txt after.txt > /dev/null && echo "source-tree results unchanged" || echo "SOURCE TREE CHANGED"
  echo "in-tree result files: $(wc -l < before.txt)" )

echo
echo "== 7. --fault-test is not the same probe as the normal runner"
D=$(fresh ad042-f)
( cd "$D" && runner --fault-test; echo "fault-test exit=$?" )
