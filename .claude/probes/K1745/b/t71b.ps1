# K1745 b: t71.ps1 for two builds, a = master e7d43c614 and b = the change, both bare links (rp= is gone), builds in
# $env:TEMP\k1745b-bld, profile k1745b-prof-drag. Before that:
# K1771 s1: the four-build A_4 table (call through scripts/perf_lock.ps1). One serve_multi.mjs port, one kept profile
# for every build ($env:TEMP\k1771-prof; gf's program cache is keyed by source), interleaved rounds (odd a b c d, even
# d c b a), each k71.mjs (k1643 + sim/wall, host, compile state; PHASES load,settle,rest,drag).
#   a = 25d18a37a (pre-flip, &rp=gf&gfh=1), b = 3fece77c8 (the flip), c = 692347c52, d = 71eaaac86 (origin/master)
#   & .\t71.ps1 -Out <dir> [-Port 5950] [-FirstRound 1] [-Rounds 3] [-Warm] [-Extra '&phw=0'] [-Tags a,d] [-Prof] [-Name r]
param([Parameter(Mandatory)][string]$Out, [int]$Port = 5950, [int]$FirstRound = 1, [int]$Rounds = 1, [switch]$Warm,
  [string]$Extra = "", [string[]]$Tags = @("a", "b"), [string]$BSha = "747a9fe52", [switch]$Prof, [string]$Name = "r", [int]$WarmCapS = 45, [string]$Root = (Join-Path $env:TEMP "k1745b-bld"), [string]$DragS = "10")
$here = $PSScriptRoot
$root = $Root
$B = [ordered]@{ a = "e7d43c614"; b = $BSha }
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$base = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none"
$q = { param($t) $base + $Extra }
$profDir = Join-Path $env:TEMP "k1745b-prof-drag"
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$maps = $Tags | ForEach-Object { "$_=$($B[$_])" }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $root) + $maps) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) { $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 } }
  $env:SETTLE_S = "20"; $env:REST_S = "10"; $env:DRAG_S = $DragS; $env:LOADCAP_S = "120"; $env:PROFILE = $profDir
  $env:PROF = if ($Prof) { "1" } else { "0" }
  if ($Warm) { foreach ($t in $Tags) { "$(Get-Date -Format HH:mm:ss) $t warm-up"; "  " + (node (Join-Path $here "..\..\K1456\s6\cold1.mjs") "http://localhost:$Port/$t/?$(& $q $t)" $profDir (Join-Path $Out "warm-$t.json") $WarmCapS) } }
  for ($r = $FirstRound; $r -lt $FirstRound + $Rounds; $r++) {
    $o = if ($r % 2) { $Tags } else { $Tags[($Tags.Count - 1)..0] }
    foreach ($t in $o) {
      $env:PHASES = "load,settle,rest,drag"
      $f = Join-Path $Out "$t-$Name$r.json"; $log = "$f.log"
      "$(Get-Date -Format HH:mm:ss) $t $Name$r"
      $pr = Start-Process -FilePath node -ArgumentList @((Join-Path $here "..\..\K1771\k71.mjs"), "http://localhost:$Port/$t", (& $q $t), $f) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
      if (-not $pr.WaitForExit(4 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
      Get-Content $log -Tail 2 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0


