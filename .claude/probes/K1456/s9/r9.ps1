# K1456 S9: S7's r7.ps1 running t9.mjs (env WAITALL=1 waits for every program). # K1456 S7 (K1744 s1's r2.ps1 running t7.mjs; call through scripts/perf_lock.ps1): serve the builds from one port
# (K1456 s1's serve_multi.mjs), refuse a busy port and check each tag serves its own commit's stamp, then t7.mjs once
# per -Runs entry (tag:link[:cpar]), each on a fresh profile deleted after, in the order given (interleave them). A
# link ending in "w" is the warm return on the previous run's profile. The CPU load at each start is noted.
#   & .\r7.ps1 -Root <buildsRoot> -Port 5975 -Tags m=73dc55625,s=<sha> -Runs m:a4,s:a4,m:dy:1 -Out <dir> [-Cap 300] [-Src]
# Links: a4 = A_4 under gf, dy = daily 1 under gf, a4n = A_4 without rp=gf. -Src writes run 1's worker sources to <Out>\src.
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5975, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 300, [switch]$Src)
$here = $PSScriptRoot; $s7 = Join-Path $here "..\s7"
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"; dy = "?daily=1&rp=gf&gfh=1&snd=none";
  a4n = "?4.FGH1HtvQeDjm6e4BII&snd=none" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $sh = $_ -split "=", 2; "$tg=$sh" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @()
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
  $prof = $null
  foreach ($r in $Runs) {
    $i++
    $parts = $r -split ":"
    $tag = $parts[0]; $lk = $parts[1]; $cp = if ($parts.Count -gt 2) { $parts[2] } else { "" }
    $warm = $lk.EndsWith("w")
    $base = if ($warm) { $lk.Substring(0, $lk.Length - 1) } else { $lk }
    if (-not $warm) { $prof = Join-Path $env:TEMP "k1456s9-prof-$tag-$lk-$(Get-Date -Format HHmmss)"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $env:NOGF = if ($base -eq "a4n") { "1" } else { "0" }
    $env:CPAR = $cp
    $env:SRCDIR = if ($Src -and $i -eq 1) { Join-Path $Out "src" } else { "" }
    $line = node (Join-Path $here "t9.mjs") "http://localhost:$Port/$tag/$($links[$base])" $prof (Join-Path $Out "t9-$i-$tag-$lk$(if ($cp) { "-p$cp" }).json") $Cap
    "$(Get-Date -Format HH:mm:ss) #$i $tag $lk$(if ($cp) { " cpar $cp" }) load $load% :: $line"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:NOGF = $null; $env:CPAR = $null; $env:SRCDIR = $null
  foreach ($p in $profs) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }
}
$global:LASTEXITCODE = 0
