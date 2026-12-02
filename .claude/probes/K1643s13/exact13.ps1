# K1643 s13: K1650's exact.ps1 with link L added and a profile of its own: master (5850) vs branch (5851), gf's first
# drawn frames at one frozen state (K1650's exact.mjs: hash-matched freeze, a still view, readback at the 1st-3rd
# composite and steady), then cmp.mjs. Serve first (serve13.ps1). Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s13" -What "exactness" -Cmd "& '.claude\probes\K1643s13\exact13.ps1'"
# env: K13_CASES (D,A,L)
param([string]$Out = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$k50 = (Resolve-Path (Join-Path $here '..\K1650')).Path
if (-not $Out) { $Out = Join-Path $here "out\exact" }
New-Item -ItemType Directory -Force $Out | Out-Null
$M = "http://localhost:5850"; $B = "http://localhost:5851"
$prof = Join-Path $here "out\exact-prof"
$cases = @{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "40"; intro = "1" }
}
$names = if ($env:K13_CASES) { $env:K13_CASES -split "," } else { @("D", "A", "L") }
foreach ($n in $names) {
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
$env:HASH = $null; $env:SIMT = $null; $env:INTRO = $null
"done $(Get-Date -Format HH:mm:ss)"
exit 0
