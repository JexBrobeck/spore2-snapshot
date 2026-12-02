$ErrorActionPreference='Stop'
$out=$PSScriptRoot
$workspace=(Resolve-Path "$out/../../../..").Path
$source="$workspace/codex-perf003-provenance"
$frozen="$workspace/codex-perf003-native-frozen"
$tools='AI-COLLABORATION/reference/audit-tools'
$a='C:/Users/Brendan/AppData/Local/spore2-audit-deps'
$node="$a/runtime/node-v24.22.3-win-x64/node.exe"
$chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
$nodeModules="$a/packages/node_modules"
$inventory=@(
 'AUDIT_2D_DESCENT','AUDIT_CPU','AUDIT_CYCLES','AUDIT_DELAY_MS','AUDIT_DESCENT_DELAY_MS','AUDIT_DESCENT_FRESH',
 'AUDIT_DESCENT_MS','AUDIT_DESCENTS','AUDIT_FIXTURE','AUDIT_MIN_FRAMES','AUDIT_PROFILE','AUDIT_SECONDS',
 'AUDIT_SETTLE_MS','AUDIT_TARGET','AUDIT_TRACE','AUDIT_WARMUP','AUDIT_WINDOW_MS','CHROME_ARGS','CHROME_PATH',
 'CPU','GITHUB_ACTIONS','GITHUB_WORKSPACE','GITHUB_WORKFLOW_SHA','GITHUB_SHA','FROZEN_SHA','H','Q','RAF','W',
 'NODE_PATH','NODE_OPTIONS','PLAYWRIGHT_BROWSERS_PATH','NATIVE_BOOT_TIMELINE'
)
function Invoke-NodePhase($name,$settings,[string[]]$arguments,$log) {
  $p=[Diagnostics.ProcessStartInfo]::new($node)
  $p.WorkingDirectory=$frozen
  $p.UseShellExecute=$false
  $p.RedirectStandardOutput=$true
  $p.RedirectStandardError=$true
  foreach($key in @($p.Environment.Keys)){
    if($key -in $inventory -or $key -match '^(AUDIT_|GITHUB_|PLAYWRIGHT_|PWDEBUG$)'){[void]$p.Environment.Remove($key)}
  }
  foreach($key in $settings.Keys){$p.Environment[$key]=[string]$settings[$key]}
  $resolved=[ordered]@{}
  foreach($key in $inventory){$resolved[$key]=if($p.Environment.ContainsKey($key)){$p.Environment[$key]}else{$null}}
  foreach($key in $inventory){
    if($settings.ContainsKey($key)) {
      if($resolved[$key] -cne [string]$settings[$key]){throw "$name missing expected value: $key"}
    } elseif($null -ne $resolved[$key]){throw "$name inherited unexpected value: $key"}
  }
  if($name -like 'offline-*' -and ($settings.Count -ne 1 -or !$settings.ContainsKey('NODE_PATH'))){throw 'Offline isolation violation'}
  if($name -eq 'preflight' -and ($settings.Count -ne 7 -or $settings.AUDIT_TARGET -ne 'preflight')){throw 'Preflight isolation violation'}
  if($name -eq 'attribution' -and ($settings.Count -ne 14 -or $settings.AUDIT_TARGET -ne 'descent')){throw 'Attribution isolation violation'}
  [ordered]@{phase=$name; environment=$resolved; arguments=$arguments} | ConvertTo-Json -Compress -Depth 5 | Add-Content "$out/phase-environments.jsonl"
  foreach($arg in $arguments){[void]$p.ArgumentList.Add($arg)}
  "node $($arguments -join ' ')" | Add-Content $log
  $process=[Diagnostics.Process]::Start($p)
  try {
    $stdout=$process.StandardOutput.ReadToEndAsync()
    $stderr=$process.StandardError.ReadToEndAsync()
    $process.WaitForExit()
    $text=$stdout.GetAwaiter().GetResult()
    $errors=$stderr.GetAwaiter().GetResult()
    [IO.File]::AppendAllText($log,$text+$errors)
    "exit $($process.ExitCode)" | Add-Content $log
    return $process.ExitCode
  } finally {$process.Dispose()}
}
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
  if($rels.Count -ne 22 -or (Compare-Object $rels $copied)){throw 'Transferred tooling manifest differs'}
  foreach($rel in $rels){
    $srcHash=(Get-FileHash "$source/$rel").Hash
    if($srcHash -ne (Get-FileHash "$frozen/$rel").Hash){throw "Transfer mismatch $rel"}
    $blob=git -C $source rev-parse "HEAD:$rel"
    if($blob -ne (git -C $source hash-object "--path=$rel" "$source/$rel")){throw "Checkout blob mismatch $rel"}
    "$srcHash $blob $rel"
  }
}
function Copy-NewResults($baseline) {
  Get-ChildItem "$tools/results" -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notin $baseline } | Copy-Item -Destination "$out/raw"
}

if(Test-Path "$out/experiment.log"){throw 'Experiment log already exists; refusing repeat'}
New-Item -ItemType Directory -Force "$out/raw" | Out-Null
Push-Location $frozen
try {
  Verify-Identity | Set-Content "$out/provenance-before-offline.txt"
  $offline=@{NODE_PATH=$nodeModules}
  $code=Invoke-NodePhase 'offline-bootstrap-readiness' $offline @('--test','--test-reporter=tap',"$out/bootstrap-readiness.test.js") "$out/bootstrap-readiness-tests.log"
  if($code -or !(Select-String -Quiet "$out/bootstrap-readiness-tests.log" -Pattern '^# pass 4$')){throw 'Bootstrap adapter tests failed'}
  $suites=[ordered]@{'self-test'=90;'descent-attribution-selftest'=54;'cpu-throttle-selftest'=14;'provenance-selftest'=10}
  foreach($suite in $suites.Keys){
    $log="$out/$suite.log"
    $code=Invoke-NodePhase "offline-$suite" $offline @("$tools/$suite.js") $log
    if($code -or !(Select-String -Quiet -Path $log -Pattern "^$($suites[$suite]) passed, 0 failed$")){throw "$suite did not pass its expected checks"}
    "$suite passed $($suites[$suite])"
  }
  $code=Invoke-NodePhase 'environment' $offline @('-e','const os=require("node:os");const p=require("playwright/package.json").version; console.log(process.version,os.version(),os.release(),os.cpus()[0].model,os.cpus().length,os.totalmem(),p); if(p!=="1.65.1" || !os.cpus()[0].model.includes("i5-9500")) process.exitCode=1;') "$out/environment.txt"
  if($code -or (Get-Item $chrome).VersionInfo.ProductVersion -ne '158.0.8127.38'){throw 'Qualified environment changed'}
  $common=@{NODE_PATH=$nodeModules;CHROME_PATH=$chrome;W='400';H='850';AUDIT_CPU='4'}
  $preflight=$common.Clone()
  $preflight.AUDIT_TARGET='preflight'
  $preflight.NATIVE_BOOT_TIMELINE="$out/preflight-startup.jsonl"
  $before=@(Get-ChildItem "$tools/results" -Name -File -ErrorAction SilentlyContinue)
  try {
    $code=Invoke-NodePhase 'preflight' $preflight @('--require',"$out/bootstrap-preload.js",'tests/serve.js',"$out/preflight-entry.js") "$out/preflight.log"
  } finally { Copy-NewResults $before }
  if($code -or !(Select-String -Quiet "$out/preflight.log" -Pattern 'runner: 1 passed, 0 failed')){throw 'Preflight failed'}
  'Browser preflight passed'
  Verify-Identity | Set-Content "$out/provenance-immediately-before-experiment.txt"
  $attribution=$common.Clone()
  $attribution.AUDIT_TARGET='descent'
  $attribution.NATIVE_BOOT_TIMELINE="$out/attribution-startup.jsonl"
  $attribution.AUDIT_DESCENTS='3'
  $attribution.AUDIT_DESCENT_FRESH='1'
  $attribution.AUDIT_DESCENT_MS='2600'
  $attribution.AUDIT_DESCENT_DELAY_MS='300'
  $attribution.AUDIT_PROFILE='1'
  $attribution.AUDIT_TRACE='1'
  $attribution.AUDIT_SETTLE_MS='900'
  $before=@(Get-ChildItem "$tools/results" -Name -File)
  try {
    $code=Invoke-NodePhase 'attribution' $attribution @('--require',"$out/bootstrap-preload.js",'tests/serve.js',"$out/native-entry.js") "$out/experiment.log"
  } finally { Copy-NewResults $before }
  "Attribution runner exit $code"
  exit $code
} finally { Pop-Location }


