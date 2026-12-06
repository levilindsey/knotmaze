# diag1206 coldload batch 5 (under the perf lock): a fourth cold in-app load of link A with screenshots at 30, 60 and 75 s
# (today's renderer while gf compiles, with the sleep state at each) and 3 s after the switch, for the look question.
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 coldload" -What "cold A shots 30/60/75 s (5900)" -Cmd "& '.claude\probes\diag1206\coldload\b5.ps1'"
param([int]$Port = 5900)
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT', 'SHOTS') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
if (-not (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { & ".\srv.ps1" -Port $Port -Dir "$env:TEMP\diag-coldload-prev\master" }
$env:SHOT = "1"; $env:SHOTS = "30,60,75"
node cold.mjs "http://127.0.0.1:$Port" "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none" "out\b5" "gfcold4" 240 *> "out\b5\gfcold4.txt"
Remove-Item Env:SHOT, Env:SHOTS
"done $(Get-Date -Format HH:mm:ss)"
exit 0
