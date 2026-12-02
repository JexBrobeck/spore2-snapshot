$ErrorActionPreference='Stop'
$out=$PSScriptRoot
$workspace=(Resolve-Path "$out/../../../..").Path
$source="$workspace/codex-perf003-provenance"
$frozen="$workspace/codex-perf003-native-frozen"
$tools='AI-COLLABORATION/reference/audit-tools'
$a='C:/Users/Brendan/AppData/Local/spore2-audit-deps'
$node="$a/runtime/node-v24.22.3-win-x64/node.exe"
$env:NODE_PATH="$a/packages/node_modules"
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
Get-ChildItem Env: | Where-Object { $_.Name -like 'AUDIT_*' -or $_.Name -in @('CPU','RAF','CHROME_ARGS','Q','GITHUB_ACTIONS') } | ForEach-Object { Remove-Item "Env:$($_.Name)" }
$env:W='400'; $env:H='850'
$env:AUDIT_CPU='4'; $env:AUDIT_DESCENTS='3'; $env:AUDIT_DESCENT_FRESH='1'
$env:AUDIT_DESCENT_MS='2600'; $env:AUDIT_DESCENT_DELAY_MS='300'
$env:AUDIT_PROFILE='1'; $env:AUDIT_TRACE='1'
$toolSha='1fb2447be05876b16b6efcc019c0d823f5224bcb'
$frozenSha='2b21e91bb0c05656c61cf00b2b518e388a6a0550'
function Verify-Identity {
  if((git -C $source rev-parse HEAD) -ne $toolSha){throw 'Tooling identity mismatch'}
  if((git -C $frozen rev-parse HEAD) -ne $frozenSha){throw 'Frozen identity mismatch'}
  if(git -C $source status --porcelain){throw 'Tooling checkout changed'}
  if(git -C $frozen status --porcelain --untracked-files=all -- . ':(exclude)AI-COLLABORATION'){throw 'Frozen production differs'}
  "tooling $toolSha"
  "frozen $frozenSha"
  $rels=@(git -C $source ls-tree -r --name-only HEAD -- $tools)
  $copied=@(Get-ChildItem "$frozen/$tools" -File -Recurse -Force | ForEach-Object { [IO.Path]::GetRelativePath($frozen,$_.FullName).Replace('\','/') } | Where-Object { $_ -notmatch '^AI-COLLABORATION/reference/audit-tools/results/preflight-[^/]+\.json$' })
  if(Compare-Object $rels $copied){throw 'Transferred tooling manifest differs'}
  foreach($rel in $rels){
    $srcHash=(Get-FileHash "$source/$rel").Hash
    if($srcHash -ne (Get-FileHash "$frozen/$rel").Hash){throw "Transfer mismatch $rel"}
    $blob=git -C $source rev-parse "HEAD:$rel"
    if($blob -ne (git -C $source hash-object "--path=$rel" "$source/$rel")){throw "Checkout blob mismatch $rel"}
    "$srcHash $blob $rel"
  }
  Get-ChildItem Env: | Where-Object { $_.Name -like 'AUDIT_*' -or $_.Name -in @('W','H','CHROME_PATH','NODE_PATH') } | ForEach-Object { "$($_.Name)=$($_.Value)" }
}
function Copy-NewResults($baseline) {
  Get-ChildItem "$tools/results" -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notin $baseline } | Copy-Item -Destination "$out/raw"
}
if(Test-Path "$out/experiment.log"){throw 'Experiment log already exists; refusing repeat'}
New-Item -ItemType Directory -Force "$out/raw" | Out-Null
Push-Location $frozen
try {
  Verify-Identity | Set-Content "$out/provenance-before-preflight.txt"
  & {
    foreach($s in @('self-test','descent-attribution-selftest','cpu-throttle-selftest','provenance-selftest')){
      "node $tools/$s.js"
      & $node "$tools/$s.js"
      "exit $LASTEXITCODE"
      if($LASTEXITCODE){throw "$s failed"}
    }
  } | Set-Content "$out/selftests.txt"
  $env:AUDIT_TARGET='preflight'
  $before=@(Get-ChildItem "$tools/results" -Name -File -ErrorAction SilentlyContinue)
  & $node tests/serve.js "$tools/cpu-throttle-run.js" | Tee-Object "$out/preflight.log"
  $code=$LASTEXITCODE
  "exit $code" | Add-Content "$out/preflight.log"
  Copy-NewResults $before
  if($code){throw 'Preflight failed'}
  $env:AUDIT_TARGET='descent'
  Verify-Identity | Set-Content "$out/provenance-immediately-before-experiment.txt"
  & $node -v | Set-Content "$out/environment.txt"
  & $node -e "const os=require('node:os'); console.log(os.version(),os.release(),os.cpus()[0].model,os.cpus().length,os.totalmem(),require('playwright/package.json').version)" | Add-Content "$out/environment.txt"
  if((& $node -p "require('playwright/package.json').version") -ne '1.65.1'){throw 'Unexpected Playwright version'}
  if((Get-Item $env:CHROME_PATH).VersionInfo.ProductVersion -ne '158.0.8127.38'){throw 'Unexpected Chrome executable version'}
  $before=@(Get-ChildItem "$tools/results" -Name -File)
  try {
    & $node tests/serve.js "$out/native-entry.js" 2>&1 | Tee-Object "$out/experiment.log"
    $code=$LASTEXITCODE
    "exit $code" | Add-Content "$out/experiment.log"
  } finally { Copy-NewResults $before }
  exit $code
} finally { Pop-Location }
