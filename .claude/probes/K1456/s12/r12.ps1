# K1456 S12: S11's r11.ps1 running t12.mjs (call through scripts/perf_lock.ps1). Serve the builds from one port (s1's
# serve_multi.mjs), refuse a busy port, check each tag serves its own commit's stamp, then t12.mjs once per -Runs
# entry (tag:link), each cold one on a fresh profile deleted at the end, in the order given (interleave them). A link
# ending in "w" is a warm return on the newest cold profile of the same tag and link. The CPU load at each start is noted.
#   & .\r12.ps1 -Root <buildsRoot> -Port 5970 -Tags m=<dir>,s=<dir> -Runs m:a4,s:a4,m:nd -Out <dir> [-Pre h1] [-Cap 300]
# Links: a4 = A_4 under gf, dy = daily 1 under gf, nd = daily 1 without gf (NOGF), a4c = A_4 with gfx=compile (a forced
# failure, TAIL 10), a4d = A_4 with the hold dropped at 3.5 s (DROPAT, TAIL 10). env WAITALL=1 waits for every program.
param([Parameter(Mandatory)][string]$Root, [int]$Port = 5970, [Parameter(Mandatory)][string[]]$Tags,
  [Parameter(Mandatory)][string[]]$Runs, [Parameter(Mandatory)][string]$Out, [string]$Pre = "", [int]$Cap = 300)
$here = $PSScriptRoot
$a4 = "?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&snd=none"
$links = @{ a4 = $a4; dy = "?daily=1&rp=gf&gfh=1&snd=none"; nd = "?daily=1&snd=none"; a4c = "$a4&gfx=compile"; a4d = $a4 }
$envs = @{ nd = @{ NOGF = "1" }; a4c = @{ TAIL = "10" }; a4d = @{ DROPAT = "3500"; TAIL = "10" } }
New-Item -ItemType Directory -Force $Out | Out-Null
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Runs = @($Runs | ForEach-Object { $_ -split "," } | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$sargs = @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root) + @($Tags | ForEach-Object { $tg, $dir = $_ -split "=", 2; "$tg=$dir" })
$srv = Start-Process node -ArgumentList $sargs -PassThru -WindowStyle Hidden
$profs = @(); $last = @{}
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener is pid $own, not my server $($srv.Id): refused"; exit 2 }
  foreach ($t in $Tags) {
    $tag, $dir = $t -split "=", 2
    $want = $dir.Substring(0, 7)
    $html = (Invoke-WebRequest "http://localhost:$Port/$tag/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$tag/$js" -UseBasicParsing).Content
    if (-not $body.Contains($want)) { "$tag ($dir) does not serve stamp $want : refused"; exit 3 }
    "$tag ($dir) serves stamp $want"
  }
  $i = 0
  foreach ($r in $Runs) {
    $i++
    $tag, $lk = $r -split ":", 2
    $warm = $lk.EndsWith("w")
    $base = if ($warm) { $lk.Substring(0, $lk.Length - 1) } else { $lk }
    if ($warm) { $prof = $last["$tag-$base"]; if (-not $prof) { "#$i $tag $lk : no cold profile yet, skipped"; continue } }
    else { $prof = Join-Path $env:TEMP "k1456s12-prof-$tag-$lk-$(Get-Date -Format HHmmssfff)"; $profs += $prof; $last["$tag-$base"] = $prof }
    $load = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $set = if ($envs.ContainsKey($base)) { $envs[$base] } else { @{} }
    foreach ($k in $set.Keys) { Set-Item "Env:$k" $set[$k] }
    try {
      $line = node (Join-Path $here "t12.mjs") "http://localhost:$Port/$tag/$($links[$base])" $prof (Join-Path $Out "t12-$Pre$i-$tag-$lk.json") $Cap
    } finally { foreach ($k in $set.Keys) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue } }
    "$(Get-Date -Format HH:mm:ss) #$Pre$i $tag $lk load $load% :: $line"
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  foreach ($p in $profs) { if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Recurse -Force -ErrorAction SilentlyContinue } }
}
$global:LASTEXITCODE = 0
