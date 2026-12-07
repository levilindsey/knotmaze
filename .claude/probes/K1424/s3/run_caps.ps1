# K1424 s1 (copied to s2): capture walks on one build (today + gf), under the perf lock (call via scripts/perf_lock.ps1).
#   pwsh run_caps.ps1 -Port 5940 -Build master [-Mazes s7,A_4,L] [-Modes today,gf] [-CensusBuild master] [-Profile name]
# gf walks today's census of -CensusBuild (default -Build): an after build need not capture today again.
param([int]$Port, [string]$Build, [string[]]$Mazes = @('s7', 'A_4', 'L'), [string[]]$Modes = @('today', 'gf'), [int]$Moves = 8, [string]$CensusBuild = '', [string]$Profile = '')
$Mazes = @($Mazes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$Modes = @($Modes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
if (-not $CensusBuild) { $CensusBuild = $Build }
if (-not $Profile) { $Profile = $Build }
$here = $PSScriptRoot
$env:PROFILE = Join-Path $env:TEMP "k1424s3-prof-$Profile"
foreach ($mz in $Mazes) {
  foreach ($md in $Modes) {
    $out = Join-Path $here "out/$Build/$mz/$md"
    if ($md -eq 'gf') { $env:CENSUS = Join-Path $here "out/$CensusBuild/$mz/today/census.json" } else { Remove-Item Env:CENSUS -ErrorAction SilentlyContinue }
    "== $Build $mz $md $((Get-Date).ToString('HH:mm:ss'))"
    node (Join-Path $here cap.mjs) "http://localhost:$Port" $out $mz $md $Moves 2>&1 | Select-Object -Last 4
  }
}
exit 0
