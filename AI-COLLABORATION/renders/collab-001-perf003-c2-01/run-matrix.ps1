param(
    [Parameter(Mandatory)][string]$RepositoryRoot,
    [Parameter(Mandatory)][string]$FreshPrefix,
    [ValidateSet(0,1)][int[]]$Detail = @(0,1)
)
$ErrorActionPreference = 'Stop'
if ($FreshPrefix -notmatch '^[a-zA-Z0-9-]+$') { throw 'Use a simple output prefix' }
$env:NODE_PATH = "$env:LOCALAPPDATA/spore2-audit-deps/packages/node_modules"
$env:CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:ISOLATION_TOOLS = "$RepositoryRoot/codex-perf003-native-frozen/AI-COLLABORATION/reference/audit-tools"
$env:ISOLATION_BOOTSTRAP = "$RepositoryRoot/codex-perf003-native-experiment/AI-COLLABORATION/renders/collab-001-perf003-native-bootstrap-recovery/bootstrap-readiness.js"
$env:W = '400'
$env:H = '850'
Remove-Item Env:CPU,Env:RAF,Env:CHROME_ARGS,Env:Q -ErrorAction SilentlyContinue
$dirs = @{baseline='codex-perf003-frozen-check'; warm='codex-perf003-geometry-reuse'; staged='codex-perf003-staged'}
$pins = @{
    baseline='2b21e91bb0c05656c61cf00b2b518e388a6a0550'
    warm='f8f443652e3b893576cba68ce5b07a4062549b4f'
    staged='857332b23fdb8a6b0d64a71ff5006e55fa115dd0'
}
$orders = @(@('baseline','warm','staged'), @('warm','staged','baseline'), @('staged','baseline','warm'))
foreach ($variant in $dirs.Keys) {
    git -C "$RepositoryRoot/$($dirs[$variant])" diff --exit-code $pins[$variant] -- . ':!AI-COLLABORATION'
    if ($LASTEXITCODE) { throw "Production identity check failed for $variant" }
}
foreach ($mode in $Detail) {
    $env:ISOLATION_DETAIL = [string]$mode
    $adapter = if ($mode -eq 0) { "comparison-minimal-original.js" } else { "comparison.js" }
    for ($i=0; $i -lt 3; $i++) {
        $env:ISOLATION_PAIR = [string]($i+1)
        foreach ($variant in $orders[$i]) {
            $env:ISOLATION_VARIANT = $variant
            $env:ISOLATION_HEAD = $pins[$variant]
            $label = "$FreshPrefix-$variant-$($i+1)-detail$mode"
            $log = "$PSScriptRoot/$label.log"
            $env:ISOLATION_RESULT = "$PSScriptRoot/$label.json"
            if ((Test-Path $log) -or (Test-Path $env:ISOLATION_RESULT)) { throw "Existing evidence for $label" }
            Push-Location "$RepositoryRoot/$($dirs[$variant])"
            try {
                node tests/serve.js "$PSScriptRoot/$adapter" *> $log
                $result = $LASTEXITCODE
                "exit=$result" >> $log
                if ($result) { exit $result }
            } finally { Pop-Location }
        }
    }
}
