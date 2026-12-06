# diag1206 coldload batch 4 (under the perf lock): stub bisect of gf's look program (stubs.mjs): today's idx 0 unstubbed,
# nine one-group stubs, all groups stubbed, and idx 3 (gf without the look form), all linked at once in one Chrome
# (KHR enabled after the link, as the worker does).
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 coldload" -What "look stub bisect (no server)" -Cmd "& '.claude\probes\diag1206\coldload\b4.ps1'"
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$fr = @("out\old\new.a.frag") + (Get-ChildItem out\b4\s.*.frag | ForEach-Object { "out\b4\$($_.Name)" }) + @("out\old\g3.frag")
$env:LATE = "1"; node ctime2.mjs "out\b1\gfcold1_src\0.vert" "out\b4\stubs.json" @fr *> "out\b4\stubs.txt"; Remove-Item Env:LATE
"done $(Get-Date -Format HH:mm:ss)"
exit 0
