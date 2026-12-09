# K1738 s1 (call through scripts/perf_lock.ps1): serve one or more builds (K1456 s1's serve_multi.mjs) on one port,
# refuse a busy port, check each tag serves its commit's stamp, then fcap.mjs once per -Runs entry (tag:link, links as
# r1.ps1's), each on a fresh profile deleted after.
#   & .\fcap.ps1 -Root <buildsRoot> -Port 5977 -Tags b=<sha>,m=<sha> -Runs b:a4,m:a4 -Out <dir> [-Cap 200]
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5977, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 200)
$here = $PSScriptRoot
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"; dy = "?daily=1&rp=gf&gfh=1&snd=none" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + $Tags
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) {
    $tag, $sha = $t -split "=", 2
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag serves $sha stamp: $($body.Contains($sha.Substring(0, 7)))"
  }
  $i = 0
  foreach ($r in $Runs) {
    $i++
    $tag, $lk = $r -split ":", 2
    $prof = Join-Path $env:TEMP "k1738-prof-fc-$tag-$lk-$(Get-Date -Format HHmmss)"
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $line = node (Join-Path $here "fcap.mjs") "http://localhost:$Port/$tag/$($links[$lk])" $prof (Join-Path $Out "fc-$i-$tag-$lk") $Cap
    "$(Get-Date -Format HH:mm:ss) #$i $tag $lk load $load% :: $line"
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
