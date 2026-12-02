# K1673 s1: K1650's exactness check (master vs branch, gf's first composites c1-c3 and a steady frame at one frozen
# state) on links A, L (Levi's link) and D, with a throwaway profile of this run's own. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1673 s1" -What "exactness A L D" -Cmd "& '.claude\probes\K1673\exact.ps1'"
# env: K73_M (master base, default http://localhost:5850), K73_B (branch, http://localhost:5851), K73_CASES (A,L,D)
param([string]$Out = "", [string]$Prof = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$k50 = Join-Path $here "..\K1650"
if (-not $Out) { $Out = Join-Path $here "out\exact" }
New-Item -ItemType Directory -Force $Out | Out-Null
$M = if ($env:K73_M) { $env:K73_M } else { "http://localhost:5850" }
$B = if ($env:K73_B) { $env:K73_B } else { "http://localhost:5851" }
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP ("k1673-exact-prof-" + (Get-Date -Format HHmmss)) }
$cases = @{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&am=instant&rp=gf&gfh=1&snd=none"; simt = "20"; intro = "0" }
}
$names = if ($env:K73_CASES) { $env:K73_CASES -split "," } else { @("A", "L", "D") }
"profile $prof"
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
"done $(Get-Date -Format HH:mm:ss)"
