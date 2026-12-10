# K1456 S13: S10's r10.ps1 on t13.mjs (adds the warm return's breakdown line per load). Same arguments, plus -Shared:
# one kept profile for every build (gf's and the ribbons' sources are the same in both, so the cache state is too).
# K1456 S10 check 6: warm returns on A_4, interleaved (m s, s m, ...), -N loads per build, each S9's t9.mjs on that
# build's KEPT warm profile (warm10.ps1's k1456s10-prof-a4-<tag>, every program linked). Prints each load's t9 line
# and the medians of pass1 (gf's first pass) and shown. Call through scripts/perf_lock.ps1.
#   & .\r10.ps1 -Root <builds> -Tags m=352d60f29,s=d8bfea421 -Out <dir> [-N 10] [-Port 5975] [-Name a4]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags, [Parameter(Mandatory)][string]$Out,
  [int]$N = 10, [int]$Port = 5975, [string]$Name = "a4", [int]$Cap = 120, [string]$Shared = "")
$here = $PSScriptRoot
$link = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$names = @($Tags | ForEach-Object { ($_ -split "=", 2)[0] })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
$res = @{}; foreach ($k in $names) { $res[$k] = @{ p = @(); s = @() } }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  foreach ($t in $Tags) {
    $tag, $sha = $t -split "=", 2
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    "$tag serves $sha stamp: $($body.Contains($sha.Substring(0, 7)))"
  }
  $env:NOGF = "0"; $env:CPAR = ""; $env:SRCDIR = ""
  for ($r = 1; $r -le $N; $r++) {
    $o = if ($r % 2) { $names } else { $names[($names.Count - 1)..0] }
    foreach ($k in $o) {
      $prof = if ($Shared) { $Shared } else { Join-Path $env:TEMP "k1456s10-prof-$Name-$k" }
      $ln = node (Join-Path $here "t13.mjs") "http://localhost:$Port/$k/$link" $prof (Join-Path $Out "w-$r-$k.json") $Cap
      $line = @($ln)[0]; "$(Get-Date -Format HH:mm:ss) r$r $k :: $line"; if (@($ln).Count -gt 1) { @($ln)[1] }
      if ($line -match 'pass1 ([\d.]+)') { $res[$k].p += [double]$Matches[1] }
      if ($line -match 'shown ([\d.]+)') { $res[$k].s += [double]$Matches[1] }
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:NOGF = $null; $env:CPAR = $null; $env:SRCDIR = $null
}
function Med([double[]]$a) { if (-not $a.Count) { return -1 }; $s = $a | Sort-Object; if ($s.Count % 2) { $s[($s.Count - 1) / 2] } else { ($s[$s.Count / 2 - 1] + $s[$s.Count / 2]) / 2 } }
foreach ($k in $names) { "MEDIAN $k pass1 $((Med $res[$k].p).ToString('0.000')) s (n $($res[$k].p.Count): $($res[$k].p -join ' '))  shown $((Med $res[$k].s).ToString('0.000')) s" }
$global:LASTEXITCODE = 0
