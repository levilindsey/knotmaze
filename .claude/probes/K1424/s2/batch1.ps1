# K1424 s1 batch 1 (run inside scripts/perf_lock.ps1 -Cmd): the mode 2 debug shot of seed 7, then A_4 and L at
# BIG=1 (2400x1600) on master (today + gf) and on the mode 2 debug build (gf).
#   master on 5940, dbg2 (dbg_patch.mjs mode 2 of master) on 5943
$here = $PSScriptRoot
function Copy-Census([string]$from, [string]$to, [string[]]$mazes) {
  foreach ($mz in $mazes) {
    New-Item -ItemType Directory (Join-Path $here "out/$to/$mz/today") -Force | Out-Null
    Copy-Item (Join-Path $here "out/$from/$mz/today/census.json") (Join-Path $here "out/$to/$mz/today/census.json") -Force
  }
}
Copy-Census master dbg2 @('s7')
& (Join-Path $here run_caps.ps1) -Port 5943 -Build dbg2 -Mazes s7 -Modes gf
$env:BIG = '1'
& (Join-Path $here run_caps.ps1) -Port 5940 -Build masterB -Mazes A_4,L -Modes today,gf
Copy-Census masterB dbg2B @('A_4', 'L')
& (Join-Path $here run_caps.ps1) -Port 5943 -Build dbg2B -Mazes A_4,L -Modes gf
$env:BIG = $null
exit 0
