param([string]$Lane)
$repo=(Resolve-Path fd-ver-01).Path
$kit=(Resolve-Path 'codex-007-qualification/AI-COLLABORATION/renders/collab-001-frontdoor-base/full-model-manifest.txt').Path
$out=(Resolve-Path fd-ver-evidence).Path
if ((git -C $repo rev-parse HEAD) -ne '9c17548ae26d0cf06ff28f275d94bbfb1a48294a' -or (git -C $repo status --porcelain)) { throw 'Wrong checkout' }
$env:TIER='full'
$env:GAME=$repo
Remove-Item Env:ONLY,Env:SEEDS,Env:REF_CHILD -ErrorAction SilentlyContinue
$completed=@('t_loadorder','t_runner_gate','t_rendered_frame','t_saves_model','t_determinism','t_health','t_climate','t_icesea','ref_planets','t_herds','t_knowhow','t_towns')
$pending=@(Get-Content $kit | Where-Object { $_ -and $_ -notin $completed -and $_ -ne 'knockouts' })
Push-Location $repo
try {
 if($Lane -eq 'knockouts') {$env:KO_RAW=Join-Path $out 'ko-raw-full.json'; $env:KO_REPORT=Join-Path $out 'ko-report-full.json'; $items=@('knockouts')}
 else {$items=for($i=[int]$Lane;$i -lt $pending.Count;$i+=2){$pending[$i]}}
 foreach($suite in $items){
   $start=[Diagnostics.Stopwatch]::StartNew()
   node "tests/$suite.js" *> "$out/$suite.log"
   $code=$LASTEXITCODE
   "$suite exit=$code ms=$($start.ElapsedMilliseconds)" | Add-Content "$out/model-$Lane.log"
 }
} finally {Pop-Location}
