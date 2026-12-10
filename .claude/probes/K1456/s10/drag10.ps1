# K1456 S10 (copy of S6 drag.ps1; -NoWarm uses the warm10.ps1 profiles k1456s10-prof-a4-<tag>): gf pass time at rest and mid-drag on A_4, master against the split (call through scripts/perf_lock.ps1).
# One serve_multi.mjs port, one kept profile per build (the first run of each is its cold warm-up, discarded), then
# -Rounds rounds alternating the order (m s, s m, ...), each K1643's k1643.mjs (PHASES load,settle,rest,drag).
#   & .\drag.ps1 -Root <builds> -Tags m=350d66a48,s2=a026474d0 -Out <dir> [-Port 5978] [-Rounds 2]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [Parameter(Mandatory)][string]$Out,
  [int]$Port = 5978, [int]$Rounds = 2, [int]$WarmCapS = 300, [string]$Query = "4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&am=instant&snd=none&phw=0",
  [string]$Prof = "", [switch]$NoWarm)  # -Prof: one kept profile for every build (the program cache is keyed by source), else one per build
$here = $PSScriptRoot
$k = Join-Path $here "..\..\K1643\k1643.mjs"
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
$names = $Tags | ForEach-Object { ($_ -split "=", 2)[0] }
try {
  Start-Sleep 2
  $env:SETTLE_S = "20"; $env:REST_S = "10"; $env:DRAG_S = "10"; $env:LOADCAP_S = "300"
  # Warm-up: cold1.mjs waits for every program (cap -WarmCapS), so the measured loads read them all from disk.
  foreach ($n in $names) {
    if ($NoWarm) { break }
    $prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1456s10-prof-a4-$n" }
    "$(Get-Date -Format HH:mm:ss) $n warm-up"
    "  " + (node (Join-Path $here "..\s6\cold1.mjs") "http://localhost:$Port/$n/?$Query" $prof (Join-Path $Out "drag-$n-warm.json") $WarmCapS)
  }
  $plan = @()
  for ($r = 1; $r -le $Rounds; $r++) { $o = if ($r % 2) { $names } else { $names[($names.Count - 1)..0] }; foreach ($n in $o) { $plan += @{ n = $n; tag = "r$r" } } }
  foreach ($p in $plan) {
    $env:PROFILE = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1456s10-prof-a4-$($p.n)" }
    $env:PHASES = "load,settle,rest,drag"
    $f = Join-Path $Out "drag-$($p.n)-$($p.tag).json"
    "$(Get-Date -Format HH:mm:ss) $($p.n) $($p.tag)"
    $log = "$f.log"
    $pr = Start-Process -FilePath node -ArgumentList @($k, "http://localhost:$Port/$($p.n)", $Query, $f) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    if (-not $pr.WaitForExit(8 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
    Get-Content $log -Tail 2 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
