# K1673 s1: master's idx 0 against the branch's, each linked cold and alone (SERIAL=1), m b b m; then the two preview
# builds the exactness check serves. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1673 s1" -What "cold link m b b m + builds" -Cmd "& '.claude\probes\K1673\t1.ps1' -Tag t1"
# Sources: out/gen_m/look_hr_p.frag and out/gen_b/look_hr_p.frag (test/k1673_gen.test.ts, = the app's idx 0: gen_m equals
# K1665's captured out/src/0.frag byte for byte).
param([string]$Tag = "t1", [string]$B = "gen_b", [switch]$NoBuild, [string]$MRef = "3e5574509", [string]$BRef = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$out = Join-Path $here "out\$Tag"
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item (Join-Path $here "out\gen_m\look_hr_p.frag") (Join-Path $out "m1.frag")
Copy-Item (Join-Path $here "out\gen_m\look_hr_p.frag") (Join-Path $out "m2.frag")
Copy-Item (Join-Path $here "out\$B\look_hr_p.frag") (Join-Path $out "b1.frag")
Copy-Item (Join-Path $here "out\$B\look_hr_p.frag") (Join-Path $out "b2.frag")
"start $(Get-Date -Format HH:mm:ss)"
$env:SERIAL = "1"
node (Join-Path $here "ctime.mjs") (Join-Path $here "out\gen_m\vs.vert") (Join-Path $out "t.json") (Join-Path $out "m1.frag") (Join-Path $out "b1.frag") (Join-Path $out "b2.frag") (Join-Path $out "m2.frag") 2>&1
$env:SERIAL = $null
"ctime done $(Get-Date -Format HH:mm:ss)"
if (-not $NoBuild) {
  $repo = Resolve-Path (Join-Path $here "..\..\..")
  $root = Join-Path $here "out\prev"
  & pwsh (Join-Path $repo "scripts\preview.ps1") -Ref $MRef -Root $root -BuildOnly 2>&1 | Select-Object -Last 3
  if ($BRef) { & pwsh (Join-Path $repo "scripts\preview.ps1") -Ref $BRef -Root $root -BuildOnly 2>&1 | Select-Object -Last 3 }
  "builds done $(Get-Date -Format HH:mm:ss)"
}
