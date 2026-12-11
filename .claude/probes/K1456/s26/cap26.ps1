# K1456 S26: S18's cap18.ps1, renamed. S18: K1745's cap_a.ps1 for drag26.mjs (rest + drag shots), with the load's backend and gf options: one
# serve_multi.mjs port and one profile, then pxcmp.mjs of every tag's shots against the first tag's. Tags must not
# start with "m" in cap_a.mjs (it appends master's old rp=gf&gfh=1); drag26.mjs never appends it. Call through
# scripts/perf_lock.ps1.
#   & .\cap26.ps1 -Root <builds> -Tags o=<sha>,o2=<sha>,s=<sha> [-Port 5981] [-Links A_4] [-OutName drag]
#     [-Angle d3d11|gl] [-GfOpts '{"ubo":true}'] [-Xq '&gfx=nokhr'] [-Mjs drag26.mjs|<path to cap_a.mjs>] [-Views rest,drag]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags,
  [int]$Port = 5981, [string[]]$Links = @("A_4"), [int]$CapMin = 15, [string]$Prof = "", [string]$OutName = "drag",
  [string]$Angle = "d3d11", [string]$GfOpts = "", [string]$Xq = "", [string]$Mjs = "", [string]$Views = "rest,drag")
$LinkStr = ($Links | ForEach-Object { $_ -split "," } | Where-Object { $_ }) -join ","
$here = $PSScriptRoot
$k = Join-Path $here ".."
$mjsPath = if ($Mjs) { $Mjs } else { Join-Path $here "drag26.mjs" }
$out = Join-Path $here "out\$OutName"; New-Item -ItemType Directory -Force $out | Out-Null
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k26_prof_$OutName" }
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$names = @($Tags | ForEach-Object { ($_ -split "=", 2)[0] })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@((Join-Path $k "s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden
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
  $env:LINKS = $LinkStr; $env:PRELOAD = "1"; $env:ANGLE = $Angle; $env:GFOPTS = $GfOpts; $env:XQ = $Xq
  $log = Join-Path $out "cap.log"
  $bases = @($names | ForEach-Object { "$_=http://localhost:$Port/$_" })
  $p = Start-Process -FilePath node -ArgumentList (@($mjsPath, $out, $prof) + $bases) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  foreach ($v in 'LINKS', 'PRELOAD', 'ANGLE', 'GFOPTS', 'XQ', 'MASK') { Remove-Item "Env:$v" -ErrorAction SilentlyContinue }
}
foreach ($lk in ($LinkStr -split ",")) {
  foreach ($v in ($Views -split ",")) {
    $a = Join-Path $out "${lk}_$($names[0])_$v.png"
    foreach ($t in $names[1..($names.Count - 1)]) {
      $b = Join-Path $out "${lk}_${t}_$v.png"
      if (-not ((Test-Path $a) -and (Test-Path $b))) { "MISSING $lk $v $t"; continue }
      $env:MASK = ""; node (Join-Path $k "s6\pxcmp.mjs") $a $b "$lk $v $($names[0])-vs-$t"; Remove-Item Env:MASK -ErrorAction SilentlyContinue
    }
  }
}
Get-Content (Join-Path $out "cap.log") | Select-String '^\[' | ForEach-Object { $_.Line.Substring(0, [Math]::Min(260, $_.Line.Length)) }
