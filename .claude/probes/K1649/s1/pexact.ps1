# K1649 s1: per case, master twice (the same-build control, hash-matched to the first) and the branch once (hash-
# matched to master), each through pexact.mjs at the same pulse clocks; then pcmp.mjs (master vs master, master vs
# branch, and how far each clock moved from the first). Call it under scripts/perf_lock.ps1.
#   & .\pexact.ps1 -Cases A,D [-M http://localhost:5860] [-B http://localhost:5861] [-Out <dir>] [-Reuse]
#   -Reuse keeps a case's master pair when both captures exist (the branch is captured again).
param([string[]]$Cases = @("A", "D", "Dfw0", "L"), [string]$M = "http://localhost:5860", [string]$B = "http://localhost:5861", [string]$Out = "", [switch]$Reuse)
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\exact" }
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1649s1-prof-exact"
$all = @{
  A    = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"; simt = "20"; intro = "0" }
  D    = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
  Dfw0 = @{ q = "196lh5l&rp=gf&gfh=1&snd=none&fw=0"; simt = "60"; intro = "1" }
  L    = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1" }
}
foreach ($n in $Cases) {
  $c = $all[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:HASH = ""
  $mj = Join-Path $Out "${n}_m1.json"
  $have = $Reuse -and (Test-Path $mj) -and (Test-Path (Join-Path $Out "${n}_m2.json"))
  if (-not $have) {
    "== $n m1 $(Get-Date -Format HH:mm:ss)"
    node "$here\pexact.mjs" $M $Out $prof $c.q "${n}_m1" 2>&1
  }
  if (-not (Test-Path $mj)) { "no master capture for $n"; continue }
  $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).hash
  if (-not $have) {
    "== $n m2 (hash $env:HASH) $(Get-Date -Format HH:mm:ss)"
    node "$here\pexact.mjs" $M $Out $prof $c.q "${n}_m2" 2>&1
  } else { "== $n master captures kept (hash $env:HASH)" }
  "== $n b (hash $env:HASH) $(Get-Date -Format HH:mm:ss)"
  node "$here\pexact.mjs" $B $Out $prof $c.q "${n}_b" 2>&1
  "== $n compare"
  node "$here\pcmp.mjs" $Out "${n}_m1" "${n}_m2" 4 2>&1
  node "$here\pcmp.mjs" $Out "${n}_m1" "${n}_b" 4 2>&1
}
$env:HASH = ""
"done $(Get-Date -Format HH:mm:ss)"
