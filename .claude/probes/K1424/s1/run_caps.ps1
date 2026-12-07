# K1424 s1: capture walks on one build (today + gf), under the perf lock (call via scripts/perf_lock.ps1).
#   pwsh run_caps.ps1 -Port 5940 -Build master [-Mazes s7,A_4,L] [-Modes today,gf]
param([int]$Port, [string]$Build, [string[]]$Mazes = @('s7', 'A_4', 'L'), [string[]]$Modes = @('today', 'gf'), [int]$Moves = 8)
$Mazes = @($Mazes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$Modes = @($Modes | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$here = $PSScriptRoot
$env:PROFILE = Join-Path $env:TEMP "k1424s1-prof-$Build"
foreach ($mz in $Mazes) {
  foreach ($md in $Modes) {
    $out = Join-Path $here "out/$Build/$mz/$md"
    if ($md -eq 'gf') { $env:CENSUS = Join-Path $here "out/$Build/$mz/today/census.json" } else { Remove-Item Env:CENSUS -ErrorAction SilentlyContinue }
    "== $Build $mz $md $((Get-Date).ToString('HH:mm:ss'))"
    node (Join-Path $here cap.mjs) "http://localhost:$Port" $out $mz $md $Moves 2>&1 | Select-Object -Last 4
  }
}
exit 0