# K1682 s2, perf-lock sequence 1: 10 loads of L on the branch build (5852) with the OLD recipe (no drain wait), at the
# unlocked frame rate (FAST: the pacing where pre-s14 differed in 3/6), pinned at L's physics hash.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1682 s2" -What "L old recipe x10" -Cmd "& '.claude\probes\K1682\seq_s2a.ps1'"
$here = $PSScriptRoot
& "$here\run.ps1" -Build branch -N 10 -Tag s2old -Fast -Hash 5de3ca76
