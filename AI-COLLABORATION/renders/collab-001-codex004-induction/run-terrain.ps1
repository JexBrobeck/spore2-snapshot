param([Parameter(Mandatory)][string]$Root)
$ErrorActionPreference='Stop'
$env:NODE_PATH='C:/Users/Brendan/AppData/Local/spore2-audit-deps/packages/node_modules'
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ISOLATION_TOOLS="$Root/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP="$Root/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:ISOLATION_QUALIFY="$Root/codex-perf003-construction/AI-COLLABORATION/renders/collab-001-perf003-c2-01/qualify.js"
$env:W='400'; $env:H='850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
$env:ISOLATION_ARM='construction'
$env:ISOLATION_DETAIL='1'
$env:ISOLATION_PAIR='1'
foreach($target in @(@('codex-perf003-construction','dac73bb7f279e900d7db841d4ed2dd69589c78ef','c5'),@('codex-perf003-c6','bdee60ff5016fcdbda4f1fb33051a7af7f27db60','c6'))){
  $folder,$sha,$label=$target
  $env:ISOLATION_VARIANT=$label
  $env:ISOLATION_HEAD=$sha
  $env:ISOLATION_RESULT="$PSScriptRoot/terrain-$label.json"
  if(Test-Path "$PSScriptRoot/terrain-$label.log"){throw "Refusing to overwrite $label"}
  Push-Location "$Root/$folder"
  try {
    git diff --exit-code $sha -- . ':!AI-COLLABORATION'
    if($LASTEXITCODE){throw "Source drift in $folder"}
    node tests/serve.js "$PSScriptRoot/terrain-attribution.cjs" *> "$PSScriptRoot/terrain-$label.log"
    "terrain-$label exit=$LASTEXITCODE" | Tee-Object -FilePath "$PSScriptRoot/status.log" -Append
  } finally {Pop-Location}
}
