# K1682 s2, perf-lock sequence 2: 6 loads of L on the branch build with the drain wait (the new recipe), then K1650's
# exactness check (A and D, master 5850 against the branch 5852).
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1682 s2" -What "L drain x6 + exact A D" -Cmd "& '.claude\probes\K1682\seq_s2b.ps1'"
$here = $PSScriptRoot
& "$here\run.ps1" -Build branch -N 6 -Tag s2drain -FxDrain -Hash 5de3ca76
& "$here\exact_s2.ps1"
