param(
 [Parameter(Mandatory)][string]$Checkout,
 [Parameter(Mandatory)][string]$ExpectedSha,
 [Parameter(Mandatory)][string]$OutputDirectory,
 [ValidateSet('hashes','model','reference','diagnostic','knockouts','loadorder')][string]$Group
)
$ErrorActionPreference='Stop'
$Checkout=(Resolve-Path -LiteralPath $Checkout).Path
if((git -C $Checkout rev-parse HEAD) -ne $ExpectedSha -or (git -C $Checkout status --porcelain)){throw 'Checkout identity mismatch'}
New-Item -ItemType Directory -Force $OutputDirectory | Out-Null
$OutputDirectory=(Resolve-Path -LiteralPath $OutputDirectory).Path
$all=(Get-Content -LiteralPath "$PSScriptRoot/full-model-manifest.txt") | Where-Object {$_}
$hashes=@('t_herds','t_knowhow','t_towns')
$items=switch($Group){
 'hashes' {$hashes}
 'model' {$all | Where-Object {$_ -notin ($hashes+@('ref_planets','knockouts'))}}
 'reference' {'ref_planets'}
 'diagnostic' {'cal/fate_hash_cause'}
 'loadorder' {'t_loadorder'}
 'knockouts' {'knockouts'}
}
if(!$items){throw 'Empty plan'}
$env:TIER='full'; $env:GAME=$Checkout
Remove-Item Env:ONLY,Env:SEEDS,Env:NODE_OPTIONS -ErrorAction SilentlyContinue
if($Group -in @('model','loadorder')){
 node -e "console.log('Acorn '+require('acorn/package.json').version)"
 if($LASTEXITCODE){throw 'Set NODE_PATH to the approved Acorn modules before starting the model group'}
}
Push-Location $Checkout
try{
 foreach($suite in $items){
  if(Test-Path -LiteralPath "$OutputDirectory/PAUSE"){break}
  $label=$suite.Replace('/','-')
  $log="$OutputDirectory/$label.log"
  if(Test-Path -LiteralPath $log){continue}
  $watch=[Diagnostics.Stopwatch]::StartNew()
  node "tests/$suite.js" *> $log
  $exit=$LASTEXITCODE
  "$suite exit=$exit elapsedMs=$($watch.ElapsedMilliseconds)" | Tee-Object -FilePath "$OutputDirectory/results.txt" -Append
 }
}finally{Pop-Location}
if((git -C $Checkout rev-parse HEAD) -ne $ExpectedSha -or (git -C $Checkout status --porcelain)){throw 'Checkout changed'}
