# K1456 S15: S11's r11.ps1 running t15.mjs (call through scripts/perf_lock.ps1). Serve the builds from one port (s1's
# serve_multi.mjs), refuse a busy port, check that the listener is that server and that each tag serves its own
# commit's stamp, then t15.mjs once per -Runs entry (tag:link[:throttle]), each cold one on a fresh profile deleted
# after, in the order given (interleave them). A link ending in "w" is the warm return on the previous run's profile.
# The CPU load at each start is noted.
#   & .\r15.ps1 -Root <buildsRoot> -Port 5950 -Tags m=<dir>,s=<dir> -Runs m:a4,s:a4,m:dy:4 -Out <dir> [-Cap 300] [-Stamp m=<sha7>]
# Links: a4 = A_4 under gf, dy = daily 1 under gf, dn = daily 1 without gf (waits for the shown maze), L = link L.
# -Shared <dir>: every run on that one kept profile (the warm-return check: both builds equally warmed; never deleted).
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5950, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 300, [string[]]$Stamp = @(),
  [string]$Shared = "")
$here = $PSScriptRoot
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"; dy = "?daily=1&rp=gf&gfh=1&snd=none"; dn = "?daily=1&snd=none";
  L = "?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$stamps = @{}; foreach ($x in @($Stamp | ForEach-Object { $_ -split "," } | Where-Object { $_ })) { $k, $v = $x -split "=", 2; $stamps[$k] = $v }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $dir = $_ -split "=", 2; "$tg=$dir" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @()
try {
  Start-Sleep 2
  $own = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess })
  if (-not ($own -contains $srv.Id)) { "port $Port listener is not my server ($($own -join ',') vs $($srv.Id)): refused"; exit 3 }
  foreach ($t in $Tags) {
    $tag, $dir = $t -split "=", 2
    $want = if ($stamps.ContainsKey($tag)) { $stamps[$tag] } else { $dir.Substring(0, 7) }
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag ($dir) serves stamp $want : $($body.Contains($want))"
  }
  $i = 0
  $prof = $null
  foreach ($r in $Runs) {
    $i++
    $parts = $r -split ":"
    $tag = $parts[0]; $lk = $parts[1]; $th = if ($parts.Count -gt 2) { $parts[2] } else { "" }
    $warm = $lk.EndsWith("w")
    $base = if ($warm) { $lk.Substring(0, $lk.Length - 1) } else { $lk }
    if ($Shared) { $prof = $Shared } elseif (-not $warm) { $prof = Join-Path $env:TEMP "k1456s15-prof-$tag-$lk-$(Get-Date -Format HHmmss)-$i"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $env:THR = $th
    $env:NOGF = if ($base -eq "dn") { "1" } else { "" }
    $line = node (Join-Path $here "t15.mjs") "http://localhost:$Port/$tag/$($links[$base])" $prof (Join-Path $Out "t15-$i-$tag-$lk$(if ($th) { "-x$th" }).json") $Cap
    "$(Get-Date -Format HH:mm:ss) #$i $tag $lk$(if ($th) { " x$th" }) load $load% :: $line"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:THR = $null; $env:NOGF = $null
  foreach ($p in $profs) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }
}
$global:LASTEXITCODE = 0
