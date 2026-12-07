# K1424 s1 batch 2 (run inside scripts/perf_lock.ps1 -Cmd): the fix's captures.
#   master on 5940, after (the lkRoute fix) on 5942
# 1. s7 gf on after (census from master); A_4 + L gf at BIG on after (census from masterB)
# 2. today A_4 in the fill look (A_4f) at BIG on master: an alternative band bar, into masterF/A_4/today
# 3. step 4: A_4, L, D_1 gf with no move, master against after (rest/<build>/<maze>/on.png)
# 4. A_4 BIG pass time, route walked: master, after, after, master
$here = $PSScriptRoot
function Copy-Census([string]$from, [string]$to, [string[]]$mazes) {
  foreach ($mz in $mazes) {
    New-Item -ItemType Directory (Join-Path $here "out/$to/$mz/today") -Force | Out-Null
    Copy-Item (Join-Path $here "out/$from/$mz/today/census.json") (Join-Path $here "out/$to/$mz/today/census.json") -Force
  }
}
Copy-Census master after @('s7')
& (Join-Path $here run_caps.ps1) -Port 5942 -Build after -Mazes s7 -Modes gf
$env:BIG = '1'
Copy-Census masterB afterB @('A_4', 'L')
& (Join-Path $here run_caps.ps1) -Port 5942 -Build afterB -Mazes A_4,L -Modes gf
"== masterF A_4f today $((Get-Date).ToString('HH:mm:ss'))"
$env:PROFILE = Join-Path $env:TEMP 'k1424s2-prof-masterF'
Remove-Item Env:CENSUS -ErrorAction SilentlyContinue
node (Join-Path $here cap.mjs) 'http://localhost:5940' (Join-Path $here 'out/masterF/A_4/today') A_4f today 8 2>&1 | Select-Object -Last 4
$env:BIG = $null
foreach ($b in @(@('restM', 5940, 'master'), @('restA', 5942, 'after'))) {
  $env:PROFILE = Join-Path $env:TEMP "k1424s2-prof-$($b[2])"
  foreach ($mz in @('A_4', 'L', 'D_1')) {
    "== $($b[0]) $mz gf rest $((Get-Date).ToString('HH:mm:ss'))"
    node (Join-Path $here cap.mjs) "http://localhost:$($b[1])" (Join-Path $here "out/rest/$($b[0])/$mz") $mz gf 0 2>&1 | Select-Object -Last 4
  }
}
$env:BIG = '1'
$i = 0
foreach ($b in @(@('master', 5940), @('after', 5942), @('after', 5942), @('master', 5940))) {
  $i++
  $env:PROFILE = Join-Path $env:TEMP "k1424s2-prof-$($b[0])"
  "== time $i $($b[0]) $((Get-Date).ToString('HH:mm:ss'))"
  node (Join-Path $here time_pass.mjs) "http://localhost:$($b[1])" A_4 (Join-Path $here "out/time_$i`_$($b[0]).json") 8 8 2>&1 | Select-Object -Last 2
}
$env:BIG = $null
$env:PROFILE = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
