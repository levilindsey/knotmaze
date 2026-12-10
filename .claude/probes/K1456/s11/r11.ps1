# K1456 S11: S9's r9.ps1 running t11.mjs (call through scripts/perf_lock.ps1). Serve the builds from one port (s1's
# serve_multi.mjs), refuse a busy port, check each tag serves its own commit's stamp, then t11.mjs once per -Runs
# entry (tag:link[:cpar]), each cold one on a fresh profile deleted after, in the order given (interleave them). A
# link ending in "w" is the warm return on the previous run's profile. The CPU load at each start is noted.
#   & .\r11.ps1 -Root <buildsRoot> -Port 5970 -Tags m=<dir>,s=<dir> -Runs m:a4,s:a4,m:dy -Out <dir> [-Cap 300] [-Stamp m=<sha7>]
# Links: a4 = A_4 under gf, dy = daily 1 under gf. env WAITALL=1 waits for every program linked.
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5970, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [int]$Cap = 300, [string[]]$Stamp = @())
$here = $PSScriptRoot
$links = @{ a4 = "?4.FGH1HtvQeDjm6e4BII&snd=none"; dy = "?daily=1&snd=none"; a4x = "?4.FGH1HtvQeDjm6e4BII&snd=none&k11nowarm=1"; dyx = "?daily=1&snd=none&k11nowarm=1" }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$stamps = @{}; foreach ($x in @($Stamp | ForEach-Object { $_ -split "," } | Where-Object { $_ })) { $k, $v = $x -split "=", 2; $stamps[$k] = $v }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $dir = $_ -split "=", 2; "$tg=$dir" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @()
try {
  # K1456 S17: wait for the server (a fixed 2 s sleep raced a slow node start under load: the fetch threw and the step died)
  for ($w8 = 0; $w8 -lt 60 -and -not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue); $w8++) { Start-Sleep -Milliseconds 500 }
  Start-Sleep 1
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
    $tag = $parts[0]; $lk = $parts[1]; $cp = if ($parts.Count -gt 2) { $parts[2] } else { "" }
    $warm = $lk.EndsWith("w")
    $base = if ($warm) { $lk.Substring(0, $lk.Length - 1) } else { $lk }
    if (-not $warm) { $prof = Join-Path $env:TEMP "k1456s11-prof-$tag-$lk-$(Get-Date -Format HHmmss)"; $profs += $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $env:CPAR = $cp
    $line = node (Join-Path $here "t11.mjs") "http://localhost:$Port/$tag/$($links[$base])" $prof (Join-Path $Out "t11-$i-$tag-$lk$(if ($cp) { "-p$cp" }).json") $Cap
    "$(Get-Date -Format HH:mm:ss) #$i $tag $lk$(if ($cp) { " cpar $cp" }) load $load% :: $line"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  $env:CPAR = $null
  foreach ($p in $profs) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue }
}
$global:LASTEXITCODE = 0
