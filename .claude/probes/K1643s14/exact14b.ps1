# K1643 s14: (1) the main thread's sample hashes on base and branch (samples.mjs) for D, A, L under rp=gf and D
# without it (T); (2) same-build controls for the pixel checks that were not 0 px (L, T: master vs master).
# Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s14" -What "samples + controls" -Cmd "& '.claude\probes\K1643s14\exact14b.ps1'"
param([string]$Out = "", [string]$Ctl = "L,T", [string]$Cases = "D,A,L,T")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\samples" }
New-Item -ItemType Directory -Force $Out | Out-Null
$M = "http://localhost:5853"; $B = "http://localhost:5854"
$prof = Join-Path $env:TEMP "k1643s14-exact-prof"
$caseDefs = [ordered]@{
  D = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  A = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
  L = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  T = @{ q = "196lh5l&snd=none"; simt = "60"; intro = "1" }
}
foreach ($n in ($Cases -split ",")) {
  if (-not $n) { continue }
  $c = $caseDefs[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
  "== samples $n master $(Get-Date -Format HH:mm:ss)"
  node "$here\samples.mjs" $M (Join-Path $Out "${n}_m.json") $prof $c.q 2>&1
  $mj = Join-Path $Out "${n}_m.json"
  if (-not (Test-Path $mj)) { "no master samples for $n"; continue }
  $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).phys
  "== samples $n branch $(Get-Date -Format HH:mm:ss)"
  node "$here\samples.mjs" $B (Join-Path $Out "${n}_b.json") $prof $c.q 2>&1
  $bj = Join-Path $Out "${n}_b.json"
  if (Test-Path $bj) {
    # (names distinct from $M / $B: PowerShell variables are case-insensitive)
    $mObj = Get-Content $mj -Raw | ConvertFrom-Json; $bObj = Get-Content $bj -Raw | ConvertFrom-Json
    $nd = 0; for ($i = 0; $i -lt $mObj.per.Count; $i++) { if ($mObj.per[$i] -ne $bObj.per[$i]) { $nd++ } }
    "== samples ${n}: master $($mObj.all) branch $($bObj.all) -> $(if ($mObj.all -eq $bObj.all) { 'SAME' } else { 'DIFFER' }) ($nd of $($mObj.per.Count) chains differ; stable m $($mObj.stable) b $($bObj.stable))"
  }
}
if ($Ctl) {
  "== controls ($Ctl): master vs master $(Get-Date -Format HH:mm:ss)"
  $env:K50_M = $M; $env:K50_B = $M; $env:K50_CASES = $Ctl
  & (Join-Path $here "exact14.ps1") -Out (Join-Path $here "out\ctl")
  Remove-Item Env:K50_M, Env:K50_B, Env:K50_CASES -ErrorAction SilentlyContinue
}
"done $(Get-Date -Format HH:mm:ss)"
