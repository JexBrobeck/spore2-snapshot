param([Parameter(Mandatory)][string]$RepositoryRoot,[Parameter(Mandatory)][string]$OutputPrefix)
$ErrorActionPreference='Stop'
if($OutputPrefix -notmatch '^[A-Za-z0-9-]+$'){throw 'Use a simple unused output prefix'}
$env:NODE_PATH="$env:LOCALAPPDATA/spore2-audit-deps/packages/node_modules"
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ISOLATION_TOOLS="$RepositoryRoot/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP="$RepositoryRoot/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:W='400';$env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
Push-Location "$RepositoryRoot/codex-perf003-staged"
try {
  $env:ISOLATION_HEAD='857332b23fdb8a6b0d64a71ff5006e55fa115dd0'
  $env:ISOLATION_VARIANT='staged'
  git diff --exit-code $env:ISOLATION_HEAD -- . ':!AI-COLLABORATION'
  if($LASTEXITCODE){throw 'Staged comparator identity mismatch'}
  foreach($detail in 0,1){
    $env:ISOLATION_DETAIL=[string]$detail
    for($i=1;$i -le 3;$i++){
      $env:ISOLATION_PAIR=[string]$i
      $order=if($i%2 -eq 1){@('hold','compile')}else{@('compile','hold')}
      foreach($arm in $order){
        $env:ISOLATION_ARM=$arm
        $label="$OutputPrefix-$arm-$i-detail$detail"
        $env:ISOLATION_RESULT="$PSScriptRoot/$label.json"
        $log="$PSScriptRoot/$label.log"
        if((Test-Path $log) -or (Test-Path $env:ISOLATION_RESULT)){throw 'Existing evidence would be overwritten'}
        node tests/serve.js "$PSScriptRoot/probe.js" *> $log
        $code=$LASTEXITCODE
        "exit=$code" >> $log
        if($code){exit $code}
      }
    }
  }
} finally {Pop-Location}
