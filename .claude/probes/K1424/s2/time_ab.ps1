# K1424 s2: gf pass time on A_4 with its route walked, master then fix2 then master again (inside scripts/perf_lock.ps1 -Cmd).
#   pwsh time_ab.ps1 [-Sec 8]
param([int]$Sec = 8)
$here = $PSScriptRoot
$env:BIG = '1'
foreach ($pair in @('5945=master', '5948=fix2', '5945=masterB')) {
  $port, $build = $pair -split '='
  $env:PROFILE = Join-Path $env:TEMP ("k1424s2-prof-" + ($build -replace 'B$', ''))
  "== $build $((Get-Date).ToString('HH:mm:ss'))"
  node (Join-Path $here time_pass.mjs) "http://localhost:$port" A_4 (Join-Path $here "out/time_$build.json") 8 $Sec 2>&1 | Select-Object -Last 2
}
$env:BIG = $null
"== time done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
