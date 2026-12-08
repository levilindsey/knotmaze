# K1456 s1 step 1 repeat: idx 0 twice, the lkGap stub twice, all look stubbed and idx 3, linked at once in one Chrome
# (ctime2.mjs, LATE=1; every source gets its own nonce). Run under the perf lock (see b4.ps1).
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$ct = (Resolve-Path "..\..\diag1206\coldload\ctime2.mjs").Path
$fr = @("out\src\0.frag", "out\b4\s.gap.frag", "out\b4\m0b.frag", "out\b4\s.gap.frag", "out\b4\s.all.frag", "out\src\3.frag")
$env:LATE = "1"; node $ct "out\src\0.vert" "out\b4\rep.json" @fr *> "out\b4\rep.txt"; Remove-Item Env:LATE
"done $(Get-Date -Format HH:mm:ss)"
exit 0
