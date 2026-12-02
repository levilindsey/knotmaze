# K1643 s14: master vs branch at one frozen state. Cases D, A, L: gf's first drawn frames (K1650's exact.mjs);
# T: today's renderer (no rp=gf) on D (today.mjs). Compare with K1650's cmp.mjs (px differing, max channel delta).
# Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s14" -What "exactness" -Cmd "& '.claude\probes\K1643s14\exact14.ps1'"
# env: K50_M (master, default http://localhost:5853), K50_B (branch, http://localhost:5854), K50_CASES (D,A,L,T)
param([string]$Out = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$k50 = Join-Path (Split-Path $here) "K1650"
if (-not $Out) { $Out = Join-Path $here "out\exact" }
New-Item -ItemType Directory -Force $Out | Out-Null
$M = if ($env:K50_M) { $env:K50_M } else { "http://localhost:5853" }
$B = if ($env:K50_B) { $env:K50_B } else { "http://localhost:5854" }
$prof = Join-Path $env:TEMP "k1643s14-exact-prof"
$cases = @{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1"; tool = "$k50\exact.mjs" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0"; tool = "$k50\exact.mjs" }
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1"; tool = "$k50\exact.mjs" }
  T = @{ q = "196lh5l&snd=none"; simt = "60"; intro = "1"; tool = "$here\today.mjs" }
}
$names = if ($env:K50_CASES) { $env:K50_CASES -split "," } else { @("D", "A", "L", "T") }
foreach ($n in $names) {
  $c = $cases[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
  "== $n master $(Get-Date -Format HH:mm:ss)"
  node $c.tool $M $Out $prof $c.q "${n}_m" 2>&1
  $mj = Join-Path $Out "${n}_m.json"
  if (-not (Test-Path $mj)) { "no master capture for $n"; continue }
  $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).hash
  "== $n branch (hash $env:HASH) $(Get-Date -Format HH:mm:ss)"
  node $c.tool $B $Out $prof $c.q "${n}_b" 2>&1
  "== $n compare"
  node "$k50\cmp.mjs" $Out "${n}_m" $Out "${n}_b" 2>&1
}
"done $(Get-Date -Format HH:mm:ss)"
