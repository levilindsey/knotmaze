# K1673 s1: one lock session: exactness (run2.ps1 -NoPerf -NoTests), a second cold m b b m (t1.ps1 -Tag t2), the
# second-cut candidates (out/c2 from make2.mjs, cold, in parallel: compare within the batch only), then pass ms and
# tests (run2.ps1 -NoExact). Servers: master 5850, branch 5851.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1673 s1" -What "exactness + cold m b b m + candidates + pass ms + tests" -Cmd "& '.claude\probes\K1673\run3.ps1'"
param([switch]$NoRun2)
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$c2 = Join-Path $here "out\c2"
$pf = Join-Path $env:TEMP ("k1673-run3-prof-" + (Get-Date -Format HHmmss))
if (-not $NoRun2) { & (Join-Path $here "run2.ps1") -NoPerf -NoTests -ProfIn $pf }
& (Join-Path $here "t1.ps1") -Tag t2 -NoBuild
"c2 start $(Get-Date -Format HH:mm:ss)"
$env:SERIAL = $null
node (Join-Path $here "ctime.mjs") (Join-Path $here "out\gen_m\vs.vert") (Join-Path $c2 "t.json") (Join-Path $c2 "bc1.frag") (Join-Path $c2 "v1.frag") (Join-Path $c2 "v3.frag") (Join-Path $c2 "v13.frag") (Join-Path $c2 "bc2.frag") 2>&1
"c2 done $(Get-Date -Format HH:mm:ss)"
if (-not $NoRun2) { & (Join-Path $here "run2.ps1") -NoExact -ProfIn $pf }
"run3 done $(Get-Date -Format HH:mm:ss)"
exit 0
