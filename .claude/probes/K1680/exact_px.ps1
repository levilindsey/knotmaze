# K1680 s1: K1650's exact.ps1 plus L (SIMT 60, intro, as K1682's run.ps1) and its own out/profile. K1650 s1: master vs branch, gf's first drawn frames at one frozen state, on D (intro, waited out) and A (am=instant).
# Run under the perf lock:  pwsh scripts/perf_lock.ps1 -Owner "claude K1650 s1" -What "exactness" -Cmd "& '.claude\probes\K1650\exact.ps1'"
# env: K50_M (master base, default http://localhost:5850), K50_B (branch base, http://localhost:5851), K50_CASES (D,A)
param([string]$Out = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\exact" }
New-Item -ItemType Directory -Force $Out | Out-Null
$M = if ($env:K50_M) { $env:K50_M } else { "http://localhost:5850" }
$B = if ($env:K50_B) { $env:K50_B } else { "http://localhost:5851" }
$prof = Join-Path $here "prof\warmp" # a copy of prof\warm (compiled shaders)
$cases = @{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
}
$names = if ($env:K50_CASES) { $env:K50_CASES -split "," } else { @("D", "A") }
foreach ($n in $names) {
  $c = $cases[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
  "== $n master $(Get-Date -Format HH:mm:ss)"
  node "$here\..\K1650\exact.mjs" $M $Out $prof $c.q "${n}_m" 2>&1
  $mj = Join-Path $Out "${n}_m.json"
  if (-not (Test-Path $mj)) { "no master capture for $n"; continue }
  $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).hash
  "== $n branch (hash $env:HASH) $(Get-Date -Format HH:mm:ss)"
  node "$here\..\K1650\exact.mjs" $B $Out $prof $c.q "${n}_b" 2>&1
  "== $n compare"
  node "$here\..\K1650\cmp.mjs" $Out "${n}_m" $Out "${n}_b" 2>&1
}
"done $(Get-Date -Format HH:mm:ss)"


