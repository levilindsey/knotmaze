# K1816: K1773 s3's t3.ps1 with its own build root ($env:TEMP\k1816-prev) and profile ($env:TEMP\k1816-prof); k3.mjs from K1773 s3kit.
# K1773 s3: t2.ps1 with -Query (the link before &am=instant&snd=none; default A_4), builds in $env:TEMP\k1773s3-prev,
# the kept profile $env:TEMP\k1773s3-prof, and k3.mjs (k73 + the collision implementation per thread).
# K1773 s2: t73.ps1 plus per-tag DRAGOPTS (-TagDrag p=<json>: a tag that maps to a build like any other and runs
# with that DRAGOPTS; -TagDrag p=pause is {"chan":false,"freeze":true}: gf's channel closed and no table rebuilds through
# the drag, so gf_worker and its slice workers get no work: the picture freezes; measurement only). Original header: A_4 drag table (call through scripts/perf_lock.ps1). Copied from K1771's t71.ps1. One serve_multi.mjs port,
# one kept profile for every build ($env:TEMP\k1773-prof), interleaved rounds (odd tags in order, even reversed),
# each k73.mjs (k71 + snapshots/s; PHASES load,settle,rest,drag).
#   builds live in -Root (default $env:TEMP\k1773-prev) under the directory -Map names per tag, e.g. -Map m=m0,f=f1
#   & .\t73.ps1 -Out <dir> -Map m=m0,f=f1 [-Port 5950] [-FirstRound 1] [-Rounds 3] [-Warm] [-Extra '&phw=0'] [-Prof] [-Name r]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string[]]$Map, [int]$Port = 5950, [int]$FirstRound = 1, [int]$Rounds = 1, [switch]$Warm,
  [string]$Extra = "", [switch]$Prof, [string]$Name = "r", [int]$WarmCapS = 45, [string]$Root = (Join-Path $env:TEMP "k1816-prev"), [string]$DragS = "10", [string[]]$TagDrag = @(), [string]$Query = "4.FGH1HtvQeDjm6e4BII")
$here = Split-Path $PSScriptRoot -Parent; $k3 = Join-Path $here "K1773\s3kit\k3.mjs"
$TD = @{}; foreach ($kv in @($TagDrag | ForEach-Object { $_ -split ";" } | Where-Object { $_ })) { $p = $kv -split "=", 2; $TD[$p[0]] = if ($p[1] -eq "pause") { '{"chan":false,"freeze":true}' } else { $p[1] } }
$root = $Root
$B = [ordered]@{}
foreach ($kv in @($Map | ForEach-Object { $_ -split "," } | Where-Object { $_ })) { $p = $kv -split "=", 2; $B[$p[0]] = $p[1] }
$Tags = @($B.Keys)
$base = "$Query&am=instant&snd=none"
$q = { param($t) $base + $Extra }
$profDir = Join-Path $env:TEMP "k1816-prof"
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$maps = $Tags | ForEach-Object { "$_=$($B[$_])" }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "K1456\s1\serve_multi.mjs"), "$Port", $root) + $maps) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) { $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 } }
  $env:SETTLE_S = "40"; $env:REST_S = "10"; $env:DRAG_S = $DragS; $env:LOADCAP_S = "120"; $env:PROFILE = $profDir
  $env:PROF = if ($Prof) { "1" } else { "0" }
  if ($Warm) { foreach ($t in $Tags) { "$(Get-Date -Format HH:mm:ss) $t warm-up"; "  " + (node (Join-Path $here "K1456\s6\cold1.mjs") "http://localhost:$Port/$t/?$(& $q $t)" $profDir (Join-Path $Out "warm-$t.json") $WarmCapS) } }
  for ($r = $FirstRound; $r -lt $FirstRound + $Rounds; $r++) {
    $o = if ($r % 2) { $Tags } else { $Tags[($Tags.Count - 1)..0] }
    foreach ($t in $o) {
      $env:PHASES = "load,settle,rest,drag"
      $env:DRAGOPTS = if ($TD.ContainsKey($t)) { $TD[$t] } else { $null }
      $f = Join-Path $Out "$t-$Name$r.json"; $log = "$f.log"
      "$(Get-Date -Format HH:mm:ss) $t $Name$r"
      $pr = Start-Process -FilePath node -ArgumentList @($k3, "http://localhost:$Port/$t", (& $q $t), $f) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
      if (-not $pr.WaitForExit(4 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
      Get-Content $log -Tail 2 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
