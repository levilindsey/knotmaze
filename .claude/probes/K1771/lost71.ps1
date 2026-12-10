# K1771 s1: lost71.mjs on the sourcemapped builds (sm_build.ps1) of a = 25d18a37a and d = 71eaaac86: which code loses
# the warm-up's WebGL context. Call through scripts/perf_lock.ps1.   & .\lost71.ps1 -Out <dir> [-Port 5951]
param([Parameter(Mandatory)][string]$Out, [int]$Port = 5951, [string]$Root = (Join-Path $env:TEMP "k1771-sm"))
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$B = [ordered]@{ a = "25d18a37a"; d = "71eaaac86" }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + ($B.Keys | ForEach-Object { "$_=$($B[$_])" })) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $B.Keys) {
    $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 }
    $q = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none" + $(if ($t -eq "a") { "&rp=gf&gfh=1" } else { "" })
    "$(Get-Date -Format HH:mm:ss) $t"
    node (Join-Path $here "lost71.mjs") "http://localhost:$Port/$t/?$q" (Join-Path $Root $B[$t]) (Join-Path $env:TEMP "k1771-prof") (Join-Path $Out "lost-$t.json")
  }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
