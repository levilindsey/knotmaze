# K1643 s14: L's intermittent branch-only pixels. One master capture, then N branch loads, each with the samples
# hash at its steady capture (exact_s.mjs), each compared with the master capture (K1650 cmp.mjs). Perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s14" -What "L repeats" -Cmd "& '.claude\probes\K1643s14\lrep.ps1'"
param([int]$N = 3, [string]$Out = "", [string]$Case = "L", [switch]$Alt)
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$k50 = Join-Path (Split-Path $here) "K1650"
if (-not $Out) { $Out = Join-Path $here "out\lrep" }
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1643s14-exact-prof"
$defs = @{
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
}
$c = $defs[$Case]
$env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
"== $Case master $(Get-Date -Format HH:mm:ss)"
node "$here\exact_s.mjs" "http://localhost:5853" $Out $prof $c.q "${Case}_m" 2>&1 | Select-String -Pattern "samples|hash|WARN"
$env:HASH = (Get-Content (Join-Path $Out "${Case}_m.json") -Raw | ConvertFrom-Json).hash
for ($k = 1; $k -le $N; $k++) {
  "== $Case branch $k $(Get-Date -Format HH:mm:ss)"
  node "$here\exact_s.mjs" "http://localhost:5854" $Out $prof $c.q "${Case}_b$k" 2>&1 | Select-String -Pattern "samples|hash|WARN"
  node "$k50\cmp.mjs" $Out "${Case}_m" $Out "${Case}_b$k" 2>&1
  if ($Alt) {
    # -Alt: a master load after each branch load, compared with the first master load (same-build floor)
    "== $Case master $k $(Get-Date -Format HH:mm:ss)"
    node "$here\exact_s.mjs" "http://localhost:5853" $Out $prof $c.q "${Case}_m$k" 2>&1 | Select-String -Pattern "samples|hash|WARN"
    node "$k50\cmp.mjs" $Out "${Case}_m" $Out "${Case}_m$k" 2>&1
  }
}
"done $(Get-Date -Format HH:mm:ss)"
