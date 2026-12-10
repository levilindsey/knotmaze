# K1456 S9 batch 2 (call through scripts/perf_lock.ps1): the daily's cold first picture, five interleaved pairs of
# the gate (g) and the change (s), then S6's px6.ps1 (A_4 + L fill, D_1 border; master, master again, the change).
param([Parameter(Mandatory)][string]$Root, [string]$G = "058b60579", [string]$S = "9fb51566f", [string]$M = "265c12f03",
  [string]$Parts = "daily,px")
$here = $PSScriptRoot
$want = @($Parts -split ",")
if ($want -contains "daily") {
  $env:WAITALL = "0"
  & (Join-Path $here "r9.ps1") -Root $Root -Port 5981 -Tags "g=$G,s=$S" -Runs "s:dy,g:dy,g:dy,s:dy,s:dy,g:dy,g:dy,s:dy,s:dy,g:dy" -Out (Join-Path $here "out\colddy") -Cap 150
}
if ($want -contains "px") {
  $prof = Join-Path $env:TEMP "k1456s9-prof-px"
  "$(Get-Date -Format HH:mm:ss) px6 start"
  & (Join-Path $here "..\s6\px6.ps1") -Root $Root -M $M -B $S -Port 5983 -Prof $prof
  "$(Get-Date -Format HH:mm:ss) px6 end"
}
exit 0
