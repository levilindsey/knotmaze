# K1424 s2: the remaining captures in one lock: no-route rest (A_4, D_1) on master and fix2, then s7 (small) and L (BIG)
# today + gf on master and gf on fix2.  pwsh round2.ps1 (inside scripts/perf_lock.ps1 -Cmd)
$here = $PSScriptRoot
& (Join-Path $here rest_caps.ps1) -Pairs "5945=restM,5948=restF" -Mazes A_4, D_1
& (Join-Path $here batch_m.ps1) -Port 5945 -Build master -Mazes s7 -Modes today, gf -Profile master -Small
& (Join-Path $here batch_m.ps1) -Port 5948 -Build fix2 -Mazes s7 -Modes gf -CensusBuild master -Profile fix2 -Small
& (Join-Path $here batch_m.ps1) -Port 5945 -Build master -Mazes L -Modes today, gf -Profile master
& (Join-Path $here batch_m.ps1) -Port 5948 -Build fix2 -Mazes L -Modes gf -CensusBuild master -Profile fix2
"== round2 done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
