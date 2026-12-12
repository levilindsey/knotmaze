# K1816: K1773 s3's run3.ps1 from .claude/probes/K1816: builds in $env:TEMP\k1816-prev, profiles k1816-cold-<tag>-<round> and k1816-rest
# K1773 s3: the load and rest checks (call through scripts/perf_lock.ps1). One serve_multi.mjs port over the builds
# in -Root (t3.ps1's), then
#   -What cold: cold3.mjs, -Rounds interleaved rounds (odd rounds in tag order, even reversed), each load on a fresh
#               profile $env:TEMP\k1773s3-cold-<tag>-<round>, removed by that exact name after the load;
#   -What rest: rest3.mjs (both links, -Rounds loads per tag and link) on the kept profile $env:TEMP\k1773s3-rest,
#               removed by that exact name after, then compare3.py.
#   & .\run3.ps1 -What cold|rest -Out <dir> -Map m=<dir>,w=<dir> [-Port 5952] [-Rounds 3] [-Query <link>]
param([Parameter(Mandatory)][ValidateSet("cold", "rest")][string]$What, [Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string[]]$Map,
  [int]$Port = 5952, [int]$Rounds = 3, [string]$Root = (Join-Path $env:TEMP "k1816-prev"), [string]$Query = "4.FGH1HtvQeDjm6e4BII",
  [string[]]$Extra = @())  # rest only: more rest3.mjs options (links=a4, block=1)
$here = Split-Path $PSScriptRoot -Parent
$B = [ordered]@{}
foreach ($kv in @($Map | ForEach-Object { $_ -split "," } | Where-Object { $_ })) { $p = $kv -split "=", 2; $B[$p[0]] = $p[1] }
$Tags = @($B.Keys)
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$maps = $Tags | ForEach-Object { "$_=$($B[$_])" }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "K1456\s1\serve_multi.mjs"), "$Port", $Root) + $maps) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  foreach ($t in $Tags) { $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 } }
  if ($What -eq "cold") {
    for ($r = 1; $r -le $Rounds; $r++) {
      $order = if ($r % 2) { $Tags } else { $Tags[($Tags.Count - 1)..0] }
      foreach ($t in $order) {
        $prof = Join-Path $env:TEMP "k1816-cold-$t-$r"
        if (Test-Path $prof) { "profile $prof exists: refused"; exit 4 }
        "$(Get-Date -Format HH:mm:ss) $t r$r  " + (node (Join-Path $here "K1773\s3kit\cold3.mjs") "http://localhost:$Port/$t/?$Query&am=instant&snd=none" $prof (Join-Path $Out "cold-$t-r$r.json"))
        Start-Sleep 2
        if (Test-Path $prof) { [IO.Directory]::Delete($prof, $true) }
      }
    }
  } else {
    $prof = Join-Path $env:TEMP "k1816-rest"
    if (Test-Path $prof) { "profile $prof exists: refused"; exit 4 }
    node (Join-Path $here "K1773\s3kit\rest3.mjs") "http://localhost:$Port" $Out $prof "tags=$($Tags -join ',')" "rounds=$Rounds" @Extra
    Start-Sleep 2
    if (Test-Path $prof) { [IO.Directory]::Delete($prof, $true) }
    python (Join-Path $here "K1773\s3kit\compare3.py") $Out
  }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
