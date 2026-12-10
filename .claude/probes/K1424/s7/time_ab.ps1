# K1424 s6 (s4's time_ab.ps1 on the s6 warm profiles k1424s7-prof-<build>): gf pass time on A_4 at rest (moves 0,
# or -Moves), A B A B over the builds in -Pairs, via s4's time_pass.mjs. Run inside scripts/perf_lock.ps1 -Cmd.
#   pwsh time_ab.ps1 -Pairs "5990=m,5993=c6" [-Rounds 2] [-Sec 8] [-Tag t1] [-Moves 0,8]
param([string]$Pairs, [int]$Rounds = 2, [int]$Sec = 8, [string]$Tag = 't', [int[]]$Moves = @(0))
$here = $PSScriptRoot
$tp = Join-Path $here 'time_pass.mjs'
$env:BIG = '1'
for ($r = 1; $r -le $Rounds; $r++) {
  foreach ($pair in ($Pairs -split ',')) {
    $port, $build = $pair -split '='
    foreach ($mv in $Moves) {
      $env:PROFILE = Join-Path $env:TEMP ("k1424s7-prof-" + $build)
      $name = "${Tag}_${build}_m${mv}_r$r"
      "== $name $((Get-Date).ToString('HH:mm:ss'))"
      node $tp "http://localhost:$port" A_4 (Join-Path $here "out/$name.json") $mv $Sec 2>&1 | Select-Object -Last 1
    }
  }
}
$env:BIG = $null
$env:PROFILE = $null
"== time done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
