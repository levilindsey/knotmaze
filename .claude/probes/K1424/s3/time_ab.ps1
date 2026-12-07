# K1424 s3: gf pass time on A_4, A B A B over the builds in -Pairs, each with its route walked (moves 8) and with none
# (moves 0). Run inside scripts/perf_lock.ps1 -Cmd.
#   pwsh time_ab.ps1 -Pairs "5950=master,5951=a60,5952=head" [-Rounds 2] [-Sec 8] [-Tag t1]
param([string]$Pairs, [int]$Rounds = 2, [int]$Sec = 8, [string]$Tag = 't')
$here = $PSScriptRoot
$env:BIG = '1'
for ($r = 1; $r -le $Rounds; $r++) {
  foreach ($pair in ($Pairs -split ',')) {
    $port, $build = $pair -split '='
    foreach ($mv in @(8, 0)) {
      $env:PROFILE = Join-Path $env:TEMP ("k1424s3-prof-" + $build)
      $name = "${Tag}_${build}_m${mv}_r$r"
      "== $name $((Get-Date).ToString('HH:mm:ss'))"
      node (Join-Path $here time_pass.mjs) "http://localhost:$port" A_4 (Join-Path $here "out/$name.json") $mv $Sec 2>&1 | Select-Object -Last 1
    }
  }
}
$env:BIG = $null
"== time done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
