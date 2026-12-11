# K1774 s1: t71.ps1 for any builds (call through scripts/perf_lock.ps1). One serve_multi.mjs port, one kept profile
# ($env:TEMP\k1774-prof; gf's program cache is keyed by source), interleaved rounds (odd in order, even reversed),
# each K1771's k71.mjs (k1643 + sim/wall, host, compile state; PHASES load,settle,rest,drag). A_4, default host.
#   & .\t74.ps1 -Out <dir> -Builds m=m,y=y [-Root $env:TEMP\k1774-sm] [-Port 5970] [-Rounds 2] [-Prof] [-Warm] [-Name r]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string[]]$Builds, [int]$Port = 5970, [int]$FirstRound = 1,
  [int]$Rounds = 1, [switch]$Warm, [string]$Extra = "", [switch]$Prof, [string]$Name = "r", [int]$WarmCapS = 45,
  [string]$Root = (Join-Path $env:TEMP "k1774-sm"), [switch]$K74, [string]$ProfDir = "", [string]$DragS = "10", [string]$Base = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none")
$here = $PSScriptRoot
$k71 = if ($K74) { Join-Path $here "k74.mjs" } else { Join-Path $here "..\K1771\k71.mjs" }
$maps = @($Builds | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Tags = @($maps | ForEach-Object { ($_ -split "=")[0] })
$q = $Base + $Extra
$profDir = if ($ProfDir) { $ProfDir } else { Join-Path $env:TEMP "k1774-prof" }
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + $maps) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) { $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 } }
  $env:SETTLE_S = "20"; $env:REST_S = "10"; $env:DRAG_S = $DragS; $env:LOADCAP_S = "120"; $env:PROFILE = $profDir
  $env:PROF = if ($Prof) { "1" } else { "0" }
  if ($Warm) { foreach ($t in $Tags) { "$(Get-Date -Format HH:mm:ss) $t warm-up"; "  " + (node (Join-Path $here "..\K1456\s6\cold1.mjs") "http://localhost:$Port/$t/?$q" $profDir (Join-Path $Out "warm-$t.json") $WarmCapS) } }
  for ($r = $FirstRound; $r -lt $FirstRound + $Rounds; $r++) {
    $o = if ($r % 2) { $Tags } else { $Tags[($Tags.Count - 1)..0] }
    foreach ($t in $o) {
      $env:PHASES = "load,settle,rest,drag"
      $f = Join-Path $Out "$t-$Name$r.json"; $log = "$f.log"
      "$(Get-Date -Format HH:mm:ss) $t $Name$r"
      $pr = Start-Process -FilePath node -ArgumentList @($k71, "http://localhost:$Port/$t", $q, $f) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
      if (-not $pr.WaitForExit(4 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
      Get-Content $log -Tail 2 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
