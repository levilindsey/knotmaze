# K1762 s2: K1456 S10's drag10.ps1 with a query per build: gf pass time at rest and mid-drag on A_4, one serve_multi.mjs
# port, one kept profile, -From..(-From + -Rounds - 1) rounds alternating the order (o k m, m k o, ...), each K1643's
# k1643.mjs (PHASES load,settle,rest,drag; the same tool and settings as drag10). -Extra appends to one build's query
# ('o=&rp=gf&gfh=1': the pre-flip gf at 25d18a37a; today's master ignores both flags).
#   & .\drag11.ps1 -Root <builds> -Tags o=25d18a37a,k=3fece77c8,m=692347c52 -Extra 'o=&rp=gf&gfh=1' -Out <dir> [-From 1] [-Rounds 4] [-NoWarm]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [Parameter(Mandatory)][string]$Out,
  [int]$Port = 5993, [int]$From = 1, [int]$Rounds = 4, [int]$WarmCapS = 60, [string]$Extra = '',
  [string]$Query = "4.FGH1HtvQeDjm6e4BII&am=instant&snd=none", [string]$Prof = "$env:TEMP\k1762s2-tprof", [switch]$NoWarm, [switch]$InThread)
# K1771 s1: no phw=0 by default (it put the physics on the main thread: ~7 fps, 99% busy, gf ~20-22 ms at a rest still
# settling, on every build the pre-flip one included; drag10.ps1 has the numbers). -InThread adds it back.
if ($InThread) { $Query += "&phw=0" }
$k56 = Join-Path $PSScriptRoot '..\..\K1456'
$k = Join-Path $PSScriptRoot '..\..\K1643\k1643.mjs'
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$ex = @{}; foreach ($e in @($Extra -split ';' | Where-Object { $_ })) { $kv = $e -split '=', 2; $ex[$kv[0]] = $kv[1] }
$q = { param($n) $Query + $(if ($ex.ContainsKey($n)) { $ex[$n] } else { '' }) }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $k56 "s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
$names = $Tags | ForEach-Object { ($_ -split "=", 2)[0] }
try {
  Start-Sleep 2
  $env:SETTLE_S = "20"; $env:REST_S = "10"; $env:DRAG_S = "10"; $env:LOADCAP_S = "300"
  foreach ($n in $names) {
    if ($NoWarm) { break }
    "$(Get-Date -Format HH:mm:ss) $n warm-up ?$(& $q $n)"
    "  " + (node (Join-Path $k56 "s6\cold1.mjs") "http://localhost:$Port/$n/?$(& $q $n)" $Prof (Join-Path $Out "drag-$n-warm.json") $WarmCapS)
  }
  $plan = @()
  for ($r = $From; $r -lt $From + $Rounds; $r++) { $o = if ($r % 2) { $names } else { $names[($names.Count - 1)..0] }; foreach ($n in $o) { $plan += @{ n = $n; tag = "r$r" } } }
  # A file <Out>.deadline (HH:mm) stops the plan before a run that would end past it (a run is about 70 s).
  $dlFile = "$Out.deadline"
  foreach ($p in $plan) {
    if (Test-Path $dlFile) { $dl = [datetime]::ParseExact((Get-Content $dlFile -TotalCount 1).Trim(), 'HH:mm', $null); if ((Get-Date).AddSeconds(75) -gt $dl) { "$(Get-Date -Format HH:mm:ss) deadline $($dl.ToString('HH:mm')): stop before $($p.n) $($p.tag)"; break } }
    $env:PROFILE = $Prof
    $env:PHASES = "load,settle,rest,drag"
    $f = Join-Path $Out "drag-$($p.n)-$($p.tag).json"
    "$(Get-Date -Format HH:mm:ss) $($p.n) $($p.tag)"
    $log = "$f.log"
    $pr = Start-Process -FilePath node -ArgumentList @($k, "http://localhost:$Port/$($p.n)", (& $q $p.n), $f) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    if (-not $pr.WaitForExit(8 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
    Get-Content $log -Tail 2 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
    try { $d = (Get-Content -Raw $f | ConvertFrom-Json).drag; if ($d) { "  drag host $($d.host.kind) sim/wall $($d.simPerWall) fps $($d.fps) gf $([math]::Round([double]$d.gpuGf.mean, 2)) ms" } } catch { "  (no drag record)" }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
