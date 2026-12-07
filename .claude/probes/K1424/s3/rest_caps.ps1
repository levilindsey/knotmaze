# K1424 s2: gf with NO route walked (moves 0) on two builds, for cmp_rest.py (run inside scripts/perf_lock.ps1 -Cmd).
#   pwsh rest_caps.ps1 -Pairs "5945=restM,5948=restF" [-Mazes A_4,D_1]
param([string]$Pairs, [string[]]$Mazes = @('A_4', 'D_1'))
$here = $PSScriptRoot
$Mazes = @($Mazes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
Remove-Item Env:CENSUS -ErrorAction SilentlyContinue
$env:BIG = '1'
foreach ($pair in ($Pairs -split ',')) {
  $port, $build = $pair -split '='
  $env:PROFILE = Join-Path $env:TEMP "k1424s3-prof-$build"
  foreach ($mz in $Mazes) {
    "== $build $mz gf rest $((Get-Date).ToString('HH:mm:ss'))"
    node (Join-Path $here cap.mjs) "http://localhost:$port" (Join-Path $here "out/$build/$mz/gf") $mz gf 0 2>&1 | Select-Object -Last 3
  }
}
$env:BIG = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
