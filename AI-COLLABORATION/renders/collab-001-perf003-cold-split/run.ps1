$ErrorActionPreference='Stop'
$d=$PSScriptRoot
$root=(Resolve-Path "$d/../../../..").Path
$a='C:/Users/Brendan/AppData/Local/spore2-audit-deps'
$node="$a/runtime/node-v24.22.3-win-x64/node.exe"
$env:ISOLATION_TOOLS="$root/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP="$root/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:NODE_PATH="$a/packages/node_modules";$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ISOLATION_RESULT="$d/result.json";$env:W='400';$env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
if(Test-Path $env:ISOLATION_RESULT){throw 'Refusing to overwrite earlier experimental evidence'}
Push-Location "$root/codex-perf003-native-frozen"
try {
 $expected='2b21e91bb0c05656c61cf00b2b518e388a6a0550'
 if((git rev-parse HEAD) -ne $expected -or (git status --porcelain --untracked-files=all -- . ':(exclude)AI-COLLABORATION')){throw 'Changed production'}
 $source="$root/codex-perf003-provenance"
 if((git -C $source rev-parse HEAD) -ne '1fb2447be05876b16b6efcc019c0d823f5224bcb'){throw 'Changed tooling'}
 $files=@(git -C $source ls-tree -r --name-only HEAD -- AI-COLLABORATION/reference/audit-tools)
 if($files.Count -ne 22){throw 'Unexpected tooling manifest'}
 & {foreach($f in $files){$h=(Get-FileHash $f).Hash;if($h -ne (Get-FileHash "$source/$f").Hash){throw "Tooling byte mismatch $f"}; "$h  $f"}}|Set-Content "$d/tooling-hashes.txt"
 if((& $node -p "require('playwright/package.json').version") -ne '1.65.1'){throw 'Unexpected Playwright version'}
 & $node --experimental-vm-modules -e "const m=require('node:vm');for(const [k,v] of Object.entries(require(process.argv[1]).variants(true))){if(k.endsWith('loader.js'))new m.Script(v.body);else new m.SourceTextModule(v.body);console.log(k,v.servedSha)}" "$d/cold-split.js" 2>&1 | Set-Content "$d/syntax.log"
 if($LASTEXITCODE){throw 'Instrumented syntax failed'}
 & $node tests/serve.js "$d/cold-split.js" 2>&1 | Tee-Object "$d/run.log"
 $code=$LASTEXITCODE;"exit $code"|Add-Content "$d/run.log";exit $code
}finally{Pop-Location}
