# K1456 S1e (call under scripts/perf_lock.ps1): b5 again on c2d vs m0d, then S1c's pair (c2 vs m0) as today's control.
$here = $PSScriptRoot
& (Join-Path $here "b5.ps1") -Step c2d -Base m0d
Copy-Item (Join-Path $here "out\b5\c2d.txt") (Join-Path $here "out\b5\c2d_r2.txt")
& (Join-Path $here "b5.ps1") -Step c2 -Base m0
Copy-Item (Join-Path $here "out\b5\c2.txt") (Join-Path $here "out\b5\c2_s1e.txt")
Copy-Item (Join-Path $here "out\b5\c2_s1c.txt") (Join-Path $here "out\b5\c2.txt")
$global:LASTEXITCODE = 0
