# K1456 S10 check 4: ov10.mjs (pass C's carrier read back on the GPU) on the change's build only (master has no carrier),
# for A_4, L, D_1 and the daily, each on a kept profile already warm for that build. Call through scripts/perf_lock.ps1.
#   & .\ov10.ps1 -Root <builds> -S <change dir> [-Secs 20] [-Only A_4,L,D_1,daily]
# Each link is served on the port its profile was warmed on (one origin per profile), from its own serve_multi.
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$S, [int]$Secs = 20,
  [string[]]$Only = @("A_4", "L", "D_1", "daily"))
$here = $PSScriptRoot
$out = Join-Path $here "out\ov"; New-Item -ItemType Directory -Force $out | Out-Null
$Only = @($Only | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$links = [ordered]@{
  A_4   = @("?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none", "k1456s10-prof-a4-s", $Secs, 5978)
  L     = @("?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none", "k1456s10-prof-pxL", $Secs, 5976)
  D_1   = @("?1&tlk=border&rp=gf&gfh=1&snd=none", "k1456s10-prof-pxD", $Secs, 5977)
  daily = @("?daily=1&rp=gf&gfh=1&snd=none", "k1456s10-prof-pxL", ($Secs + 10), 5976)
}
foreach ($k in $links.Keys) {
  if ($Only -notcontains $k) { continue }
  $q, $pn, $sec, $Port = $links[$k]
  # the px tool served the change as tag b, warm10 as tag s: same origin either way (the path is not part of it)
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "$k port $Port busy: refused"; continue }
  $srv = Start-Process node -ArgumentList @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root, "s=$S") -PassThru -WindowStyle Hidden
  try {
    Start-Sleep 2
    $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
    if ($own -ne $srv.Id) { "$k port $Port listener $own is not my server $($srv.Id): refused"; continue }
    $line = node (Join-Path $here "ov10.mjs") "http://localhost:$Port/s/$q" (Join-Path $env:TEMP $pn) (Join-Path $out "ov-$k.json") "$sec" 1
    "$(Get-Date -Format HH:mm:ss) $k :: $line"
  } finally {
    Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  }
}
$global:LASTEXITCODE = 0