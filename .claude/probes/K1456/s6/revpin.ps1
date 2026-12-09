# K1456 S6: mid-reveal 0 px (call through scripts/perf_lock.ps1). K1472's pinsheet.mjs (reveal pinned from the
# start, every gf program compiled, the slept phw=0 state) at fixed reveal fractions: master on profile P1, the
# split on P2, master again on P1 (the control); then pxcmp.mjs per fraction (m vs m2 = control, m2 vs s).
#   & .\revpin.ps1 -Root <builds> -Tags m=350d66a48,s=a026474d0 -Out <dir> [-Port 5979] [-Fr 0.4,0.7] [-MaxS 360]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [Parameter(Mandatory)][string]$Out,
  [int]$Port = 5979, [string]$Fr = "0.4,0.7", [int]$MaxS = 360, [string]$Link = "4.FGH1HtvQeDjm6e4BII&gfh=1&bg=none&prp=off", [string]$ProfM = "", [string]$ProfS = "")
$here = $PSScriptRoot
$pin = Join-Path $here "..\..\K1472\pinsheet.mjs"
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
$m, $s = $Tags | ForEach-Object { ($_ -split "=", 2)[0] }
$stamp = Get-Date -Format HHmmss
try {
  Start-Sleep 2
  $env:FR = $Fr; $env:MAXS = "$MaxS"; $env:VW = "900"; $env:VH = "900"
  foreach ($run in @(@{ t = $m; n = "m1"; p = "P1" }, @{ t = $s; n = "s"; p = "P2" }, @{ t = $m; n = "m2"; p = "P1" })) {
    # -ProfM / -ProfS: profiles that already hold every program (drag.ps1's warm-ups), else fresh ones.
    $env:PROFILE = if ($run.p -eq "P1" -and $ProfM) { $ProfM } elseif ($run.p -eq "P2" -and $ProfS) { $ProfS } else { Join-Path $env:TEMP "k1456s6-prof-rev-$($run.p)-$stamp" }
    "$(Get-Date -Format HH:mm:ss) $($run.n)"
    $log = Join-Path $Out "$($run.n).log"
    $pr = Start-Process -FilePath node -ArgumentList @($pin, "http://localhost:$Port/$($run.t)", $Link, "gf", (Join-Path $Out $run.n)) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    if (-not $pr.WaitForExit(12 * 60000)) { "  KILLED"; Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue }
    Get-Content $log | Where-Object { $_ -match "all compiled|asleep|pageerror|f\d t=" } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(260, $_.Length)) }
  }
  $k = 0
  foreach ($f in ($Fr -split ",")) {
    node (Join-Path $here "pxcmp.mjs") (Join-Path $Out "m1_f$k.png") (Join-Path $Out "m2_f$k.png") "fr $f control m1-m2"
    node (Join-Path $here "pxcmp.mjs") (Join-Path $Out "m2_f$k.png") (Join-Path $Out "s_f$k.png") "fr $f m2-s"
    $k++
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
