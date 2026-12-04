$ErrorActionPreference='Stop'
$work=(Resolve-Path ca6-evidence).Path
$old=Join-Path $work 'node-v24.22.1-win-x64.exe'
$prior=(Resolve-Path 'codex-baseline001/AI-COLLABORATION/renders/collab-001-baseline-001-attribution/main.json').Path
Remove-Item Env:GAME,Env:ONLY,Env:SEEDS -ErrorAction SilentlyContinue
$env:TIER='full'
$targets=@(
  @{Root='ca6-historical-b11';Name='b11-old';Node=$old},
  @{Root='ca6-historical-b63';Name='b63-old';Node=$old},
  @{Root='bl-main';Name='5011-old';Node=$old},
  @{Root='bl-main';Name='5011-current';Node=(Get-Command node).Source}
)
foreach($t in $targets){
  $diagnostic=Join-Path $work 'historical-diagnostic.cjs'
  $probe=Join-Path $work 'state-probe.cjs'
  $local=(Resolve-Path $t.Root).Path
  Push-Location $local
  try {
    & $t.Node $diagnostic $local *> (Join-Path $work "$($t.Name)-diagnostic.log")
    "$($t.Name) diagnostic exit=$LASTEXITCODE" | Add-Content "$work/run.log"
    & $t.Node $probe $local "$work/$($t.Name)-state.json" $prior *> (Join-Path $work "$($t.Name)-state.log")
    "$($t.Name) state probe exit=$LASTEXITCODE" | Add-Content "$work/run.log"
  } finally {Pop-Location}
}
$paths=@($targets | ForEach-Object {"$work/$($_.Name)-state.json"} | Where-Object {Test-Path -LiteralPath $_})
if($paths.Count -ge 2){node "$work/compare.cjs" @paths *> "$work/compare.log"}
