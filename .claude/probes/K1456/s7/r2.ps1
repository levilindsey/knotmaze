# K1744 s1 (a copy of K1738 s1's r1.ps1 running t2.mjs; call through scripts/perf_lock.ps1): serve the builds from one port (K1456 s1's serve_multi.mjs), refuse
# a busy port and check each tag serves its own commit's stamp, then t2.mjs once per -Runs entry (tag:link), each on a
# fresh profile deleted after, in the order given (interleave them). The CPU load at each start is noted.
#   & .\r1.ps1 -Root <buildsRoot> -Port 5975 -Tags m=d2a371671,s=<sha> -Runs m:a4,s:a4,m:dy -Out <dir> [-Cap 300]
# Links: a4 = A_4 under gf, dy = daily 1 under gf, a4n = A_4 without rp=gf (NOGF), a4i = A_4 am=instant under gf, a4x = A_4 under gf with k1738nw (the k1738-exp build skips wave 1),
# a4l / a4c = A_4 under gf with gfx=lost (the loss guard at its limit) / gfx=compile (gf's fallbacks).
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5975, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 300, [string]$Suffix = "")
$here = $PSScriptRoot
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"; dy = "?daily=1&rp=gf&gfh=1&snd=none";
  a4n = "?4.FGH1HtvQeDjm6e4BII&snd=none"; a4i = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none&am=instant";
  a4x = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none&k1738nw";
  a4l = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none&gfx=lost"; a4c = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none&gfx=compile" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $sh = $_ -split "=", 2; "$tg=$sh" })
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
  $profs = @()
  $prof = $null
  foreach ($r in $Runs) {
    $i++
    $tag, $lk = $r -split ":", 2
    # a link ending in "w" is the warm return: the previous run's profile again (its disk cache warm)
    $warm = $lk.EndsWith("w")
    $base = if ($warm) { $lk.Substring(0, $lk.Length - 1) } else { $lk }
    if (-not $warm) { $prof = Join-Path $env:TEMP "k1744-prof-$tag-$lk-$(Get-Date -Format HHmmss)"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    if ($base -eq "a4n") { $env:NOGF = "1" } else { $env:NOGF = "0" }
    $line = node (Join-Path $here "t2.mjs") "http://localhost:$Port/$tag/$($links[$base])" $prof (Join-Path $Out "t2-$i-$tag-$lk$Suffix.json") $Cap
    "$(Get-Date -Format HH:mm:ss) #$i $tag $lk load $load% :: $line"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:NOGF = $null
  foreach ($p in $profs) { Remove-Item $p -Recurse -Force -ErrorAction SilentlyContinue }
}
$global:LASTEXITCODE = 0
