# K1649 s2: per case, master (m1), optionally master again (m2, the same-build control), the branch (b) and
# optionally the branch with the shader flow off live (s0: __knotGfOpts.sflow = false, which bakes the sway like
# master), each hash-matched to m1, through pflow.mjs at the same flow clocks; then pcmp.mjs against m1.
# Call it under scripts/perf_lock.ps1.
#   & .\pflow.ps1 -Cases D,D1 [-M http://localhost:5865] [-B http://localhost:5866] [-Out <dir>]
param([string[]]$Cases = @("Dfw0", "Lfw0", "Afw0"), [string]$M = "http://localhost:5865", [string]$B = "http://localhost:5866", [string]$Out = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\flow" }
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1649s2-prof-flow"
$F3 = "37,37.9,41.3"
$all = @{
  D    = @{ q = "196lh5l&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1"; flows = $F3; runs = @("m1", "m2", "b", "s0") }
  D1   = @{ q = "196lh5l&rp=gf&gfh=1&snd=none&fw=1"; simt = "60"; intro = "1"; flows = $F3; runs = @("m1", "b") }
  Dfw0 = @{ q = "196lh5l&rp=gf&gfh=1&snd=none&fw=0"; simt = "60"; intro = "1"; flows = "37"; runs = @("m1", "b") }
  Lfw0 = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none&fw=0"; simt = "60"; intro = "1"; flows = "37"; runs = @("m1", "b") }
  Afw0 = @{ q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none&fw=0"; simt = "20"; intro = "0"; flows = "37"; runs = @("m1", "b") }
  L    = @{ q = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"; simt = "60"; intro = "1"; flows = $F3; runs = @("m1", "b") }
}
$env:WATCHDOG = "0"
foreach ($n in $Cases) {
  $c = $all[$n]
  $env:SIMT = $c.simt; $env:INTRO = $c.intro; $env:FLOWS = $c.flows; $env:HASH = ""; $env:SFLOW = "1"
  $k = ($c.flows -split ",").Count
  foreach ($r in $c.runs) {
    $base = if ($r -like "m*") { $M } else { $B }
    $env:SFLOW = if ($r -eq "s0") { "0" } else { "1" }
    "== $n $r (hash '$env:HASH') $(Get-Date -Format HH:mm:ss)"
    node "$here\pflow.mjs" $base $Out $prof $c.q "${n}_$r" 2>&1
    if ($r -eq "m1") {
      $mj = Join-Path $Out "${n}_m1.json"
      if (-not (Test-Path $mj)) { "no master capture for $n"; break }
      $env:HASH = (Get-Content $mj -Raw | ConvertFrom-Json).hash
    }
  }
  "== $n compare"
  foreach ($r in $c.runs) { if ($r -ne "m1" -and (Test-Path (Join-Path $Out "${n}_$r.json"))) { node "$here\..\s1\pcmp.mjs" $Out "${n}_m1" "${n}_$r" $k 2>&1 } }
}
$env:HASH = ""; $env:SFLOW = ""; $env:FLOWS = ""; $env:WATCHDOG = ""
"done $(Get-Date -Format HH:mm:ss)"
