# K1682 s2: K1650's exactness check (exact.mjs + cmp.mjs, unchanged but for the drain wait) on master (5850) against
# the branch build (5852), cases D (intro) and A (am=instant), with this probe's own profile and output folder.
# Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1682 s2" -What "exact A D" -Cmd "& '.claude\probes\K1682\exact_s2.ps1'"
param([string]$Out = "", [string]$M = "http://localhost:5850", [string]$B = "http://localhost:5852", [string]$Which = "D,A")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$k50 = Join-Path $here "..\K1650"
if (-not $Out) { $Out = Join-Path $here "out\exact_s2" }
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1682-prof"
$cases = @{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
}
foreach ($n in ($Which -split ",")) {
  $c = $cases[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
  "== $n master $(Get-Date -Format HH:mm:ss)"
  node "$k50\exact.mjs" $M $Out $prof $c.q "${n}_m" 2>&1
  $mj = Join-Path $Out "${n}_m.json"
  if (-not (Test-Path $mj)) { "no master capture for $n"; continue }
  $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).hash
  "== $n branch (hash $env:HASH) $(Get-Date -Format HH:mm:ss)"
  node "$k50\exact.mjs" $B $Out $prof $c.q "${n}_b" 2>&1
  "== $n compare"
  node "$k50\cmp.mjs" $Out "${n}_m" $Out "${n}_b" 2>&1
}
"done $(Get-Date -Format HH:mm:ss)"
