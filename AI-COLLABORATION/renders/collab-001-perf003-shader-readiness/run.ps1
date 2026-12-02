param([Parameter(Mandatory)][string]$RepositoryRoot,[Parameter(Mandatory)][string]$CandidateSha,[string]$OutputPrefix='matrix')
$ErrorActionPreference='Stop'
if($OutputPrefix -notmatch '^[a-zA-Z0-9-]+$'){throw 'Use an unused output prefix'}
$env:NODE_PATH="$env:LOCALAPPDATA/spore2-audit-deps/packages/node_modules"
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ISOLATION_TOOLS="$RepositoryRoot/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP="$RepositoryRoot/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:W='400'; $env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
$stagedSha='857332b23fdb8a6b0d64a71ff5006e55fa115dd0'
$stagedDir="$RepositoryRoot/codex-perf003-staged"
$candidateDir="$RepositoryRoot/codex-perf003-shader-ready"
foreach($pin in @(@($stagedDir,$stagedSha), @($candidateDir,$CandidateSha))){
 $dir,$sha=$pin
 git -C $dir diff --exit-code $sha -- . ':!AI-COLLABORATION'
 if($LASTEXITCODE){throw "Production identity mismatch at $dir"}
}
$orders=@(
 @('staged','hold','compile','readiness'),
 @('hold','readiness','staged','compile'),
 @('compile','staged','readiness','hold')
)
foreach($detail in 0,1) {
 $env:ISOLATION_DETAIL=[string]$detail
 $count=if($detail -eq 0){3}else{1}
 for($i=0;$i -lt $count;$i++) {
  $env:ISOLATION_PAIR=[string]($i+1)
  foreach($arm in $orders[$i]) {
   $env:ISOLATION_ARM=$arm
   $env:ISOLATION_VARIANT=$arm
   $env:ISOLATION_HEAD=if($arm -eq 'readiness'){$CandidateSha}else{$stagedSha}
   $label="$OutputPrefix-$arm-$($i+1)-detail$detail"
   $env:ISOLATION_RESULT="$PSScriptRoot/$label.json"
   $log="$PSScriptRoot/$label.log"
   if((Test-Path $log) -or (Test-Path $env:ISOLATION_RESULT)){throw "Existing evidence for $label"}
   Push-Location $(if($arm -eq 'readiness'){$candidateDir}else{$stagedDir})
   try {
    node tests/serve.js "$PSScriptRoot/compare.js" *> $log
    $result=$LASTEXITCODE
    "exit=$result" >> $log
    if($result){exit $result}
   } finally {Pop-Location}
  }
 }
}
