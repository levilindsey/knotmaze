# K1456 s1 step 1: diag1206 coldload's b4.ps1 on TODAY's idx 0 (dump.ptest.ts -> out/src, stubs.mjs -> out/b4):
# idx 0 unstubbed, the ten one-group stubs and all-stubbed, and idx 3, linked at once in one Chrome (ctime2.mjs, LATE=1),
# with each fragment's HLSL (out/b4/hl). Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1456 s1" -What "look stub bisect (no server)" -Cmd "& '.claude\probes\K1456\s1\b4.ps1'"
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$ct = (Resolve-Path "..\..\diag1206\coldload\ctime2.mjs").Path
$fr = @("out\src\0.frag") + (Get-ChildItem out\b4\s.*.frag | ForEach-Object { "out\b4\$($_.Name)" }) + @("out\src\3.frag")
$env:LATE = "1"; $env:HLSL = "out\b4\hl"; node $ct "out\src\0.vert" "out\b4\stubs.json" @fr *> "out\b4\stubs.txt"; Remove-Item Env:LATE; Remove-Item Env:HLSL
"done $(Get-Date -Format HH:mm:ss)"
exit 0
