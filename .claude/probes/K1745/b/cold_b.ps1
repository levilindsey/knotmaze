# K1745 b: the cold table. A_4 on a fresh profile per load, the builds alternating each round (K1456 S7's t7.mjs:
# worker, sources, links, gf's first pass, the show, from navigation start). Call through perf_lock.ps1.
#   & .\cold_b.ps1 -Root <builds> -Tags b=e7d43c614,s=747a9fe52 [-Port 5962] [-Rounds 3] [-Out <dir>]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [int]$Port = 5962, [int]$Rounds = 3,
  [string]$Out = "", [string]$Link = "4.FGH1HtvQeDjm6e4BII&snd=none")
$here = $PSScriptRoot
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (-not $Out) { $Out = Join-Path $here "out\cold2" }
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  foreach ($t in $Tags) {
    $tag, $dir = $t -split "=", 2
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag serves $dir stamp: $($body.Contains($dir.Substring(0, 7)))"
  }
  $n = 0
  for ($r = 1; $r -le $Rounds; $r++) {
    foreach ($t in $Tags) {
      $n++; $tag = ($t -split "=", 2)[0]
      $prof = Join-Path $env:TEMP "k1745b-prof-cold-$n-$(Get-Date -Format HHmmss)"
      $f = Join-Path $Out "$n-$tag-t7-a4.json"
      $lines = node (Join-Path $here "..\..\K1456\s7\t7.mjs") "http://localhost:$Port/$tag/?$Link" $prof $f 240
      "$(Get-Date -Format HH:mm:ss) #$n $tag :: " + (($lines | Select-Object -Last 1) -as [string])
      Start-Sleep 1
      Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
exit 0
