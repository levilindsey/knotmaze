# K1774 s1: same74.mjs on one build for A_4 and the daily (call through scripts/perf_lock.ps1).
#   & .\same74.ps1 -Out <dir> -Build m [-Root $env:TEMP\k1774-sm] [-Port 5971]
param([Parameter(Mandatory)][string]$Out, [string]$Build = "m", [int]$Port = 5971, [string]$Root = (Join-Path $env:TEMP "k1774-sm"))
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root, "$Build=$Build") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$Build/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build not served"; exit 3 }
  foreach ($l in @(@("A_4", "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none"), @("daily", "daily=1&am=instant&snd=none"))) {
    $prof = Join-Path $env:TEMP "k1774-prof-same-$($l[0])"
    if (Test-Path $prof) { Remove-Item -Recurse -Force $prof }
    "$(Get-Date -Format HH:mm:ss) $($l[0])"
    node (Join-Path $here "same74.mjs") "http://localhost:$Port/$Build" $l[1] (Join-Path $Out "same-$Build-$($l[0]).json") $prof
  }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
$global:LASTEXITCODE = 0
