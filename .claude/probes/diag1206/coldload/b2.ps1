# diag1206 coldload batch 2 (under the perf lock): today's idx 0 (the look program, from batch 1's in-app sources)
# linked alone on a fresh profile, serial: control (KHR parallel on before the link), late enable (as the compile
# worker does), and control again while a second Chrome runs link A under today's renderer (the app's own load);
# then the HLSL translation of all 12 gf programs (compile only).
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 coldload" -What "idx0 solo links (5900)" -Cmd "& '.claude\probes\diag1206\coldload\b2.ps1'"
param([int]$Port = 5900, [string]$Src = "out\b1\gfcold1_src", [string]$Only = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
Set-Location $here
$out = "out\b2"
New-Item -ItemType Directory -Force $out | Out-Null
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$env:SERIAL = "1"
$vs = "$Src\0.vert"; $f0 = "$Src\0.frag"
function ct([string]$n) { "== $n $(Get-Date -Format HH:mm:ss) late=$env:LATE"; node ctime2.mjs $vs "$out\$n.json" $f0 2>&1 | Select-Object -First 3 }
if (-not $Only -or 'e1' -match $Only) { ct "e1" }
if (-not $Only -or 'l1' -match $Only) { $env:LATE = "1"; ct "l1"; Remove-Item Env:LATE }
if (-not $Only -or 'bg' -match $Only) {
  if (-not (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { & ".\srv.ps1" -Port $Port -Dir "$env:TEMP\diag-coldload-prev\master" }
  $env:SERIAL = $null
  $bg = Start-Process node -ArgumentList "cold.mjs", "http://127.0.0.1:$Port", "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none", $out, "bgold", "150" -PassThru -WindowStyle Hidden -RedirectStandardOutput "$out\bgold.txt" -RedirectStandardError "$out\bgold.err"
  $env:SERIAL = "1"
  Start-Sleep -Seconds 12
  ct "bg"
  if (-not $bg.HasExited) { $bg | Wait-Process -Timeout 200 -ErrorAction SilentlyContinue }
}
if (-not $Only -or 'ap' -match $Only) {
  if (-not (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { & ".\srv.ps1" -Port $Port -Dir "$env:TEMP\diag-coldload-prev\master" }
  $env:APP = "http://127.0.0.1:$Port/?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none"; ct "ap"; Remove-Item Env:APP
}
if (-not $Only -or 'e2' -match $Only) { ct "e2" }
if (-not $Only -or 'hl' -match $Only) {
  "== hlsl $(Get-Date -Format HH:mm:ss)"
  $frags = 0..11 | ForEach-Object { "$Src\$_.frag" } | Where-Object { Test-Path $_ }
  node hlsl.mjs "$out\hlsl" @frags 2>&1 | Select-Object -First 14
}
foreach ($k in 'SERIAL', 'LATE') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
"done $(Get-Date -Format HH:mm:ss)"
exit 0
