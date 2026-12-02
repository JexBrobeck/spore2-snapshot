$ErrorActionPreference='Stop'
$d=$PSScriptRoot
$root=(Resolve-Path "$d/../../../..").Path
$a='C:/Users/Brendan/AppData/Local/spore2-audit-deps'
$node="$a/runtime/node-v24.22.3-win-x64/node.exe"
$env:ISOLATION_TOOLS="$root/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP="$root/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:NODE_PATH="$a/packages/node_modules"
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:W='400'; $env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
$variants=@{baseline=@('codex-perf003-native-frozen','2b21e91bb0c05656c61cf00b2b518e388a6a0550');candidate=@('codex-perf003-geometry-reuse','f8f443652e3b893576cba68ce5b07a4062549b4f')}
$out=$env:ISOLATION_OUTPUT
if(!$out -or !(Test-Path -LiteralPath $out)){throw 'Set ISOLATION_OUTPUT to an existing empty directory'}
$out=(Resolve-Path -LiteralPath $out).Path
if(Get-ChildItem -LiteralPath $out -Force){throw 'Refusing to overwrite evidence'}
foreach($pair in 1,2,3){
 $order=if($pair -eq 2){'baseline','candidate'}else{'candidate','baseline'}
 foreach($name in $order){
  $env:ISOLATION_PAIRS="$pair"; $env:ISOLATION_VARIANT=$name; $env:ISOLATION_RESULT="$out/$name-$pair.json"
  Push-Location "$root/$($variants[$name][0])"
  try {
   git diff --exit-code $variants[$name][1] -- . ':(exclude)AI-COLLABORATION'
   if($LASTEXITCODE -or (git status --porcelain --untracked-files=all -- . ':(exclude)AI-COLLABORATION')){throw 'Changed implementation'}
   "$pair $name" | Add-Content "$out/run-order.txt"
   & $node tests/serve.js "$d/comparison.js" 2>&1 | Tee-Object "$out/$name-$pair.log"
   $code=$LASTEXITCODE; "exit $code" | Add-Content "$out/$name-$pair.log"
  } finally {Pop-Location}
 }
}
