$ErrorActionPreference='Stop'
$d=$PSScriptRoot
$workspace=(Resolve-Path "$d/../../../..").Path
$a='C:/Users/Brendan/AppData/Local/spore2-audit-deps'
$env:ISOLATION_BOOTSTRAP=(Resolve-Path "$workspace/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js").Path
$env:ISOLATION_RESULT="$d/native-samples.json"
$env:NODE_PATH="$a/packages/node_modules"
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:W='400'; $env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
if(Test-Path $env:ISOLATION_RESULT){throw 'Existing sample evidence'}
Push-Location "$workspace/codex-perf003-native-frozen"
try {
 if((git rev-parse HEAD) -ne '2b21e91bb0c05656c61cf00b2b518e388a6a0550' -or (git status --porcelain --untracked-files=all -- . ':(exclude)AI-COLLABORATION')){throw 'Frozen identity mismatch'}
 $source="$workspace/codex-perf003-provenance"
 if((git -C $source rev-parse HEAD) -ne '1fb2447be05876b16b6efcc019c0d823f5224bcb'){throw 'Tooling identity mismatch'}
 $files=@(git -C $source ls-tree -r --name-only HEAD -- AI-COLLABORATION/reference/audit-tools)
 if($files.Count -ne 22){throw 'Unexpected reviewed tooling manifest'}
 & {foreach($f in $files){$h=(Get-FileHash $f).Hash;if($h -ne (Get-FileHash "$source/$f").Hash){throw "Tooling byte mismatch $f"}; "$h  $f"}} | Set-Content "$d/provenance.txt"
 $runtime="$a/runtime/node-v24.22.3-win-x64/node.exe"
 if((& $runtime -p "require('playwright/package.json').version") -ne '1.65.1'){throw 'Unexpected Playwright'}
 & $runtime tests/serve.js "$d/native-isolation.js" | Tee-Object "$d/native-run.log"
 $code=$LASTEXITCODE
 "exit $code" | Add-Content "$d/native-run.log"
 exit $code
} finally {Pop-Location}
