# K1745 b: cap_a.ps1 on cap_b.mjs (links knot/explore/fire/mino too; env PF=1 for the pluck + finish). Before that:
# K1745 a: K1456 S13's cap13.ps1 on cap_a.mjs (tags m* load master's `&rp=gf&gfh=1`, the rest the bare link), its
# tools read from K1456. Before that:
# K1456 S13: S12's cap12.ps1 with any number of loads per build (tags m,m2,m3=<master dir>, s,s2,s3=<change dir>),
# one serve_multi.mjs port and one profile, then pxcmp.mjs of every tag's still against the first tag's, plain and
# with the named masks (MASKS below: the start marker's colored dot, K98/K390, whose ring color differs between
# loads of one build), and a crop of each link's dot box from every tag side by side. Call through perf_lock.ps1.
#   & .\cap13.ps1 -Root <builds> -Tags m=f1c14db18,m2=f1c14db18,s=24ad8c339 [-Port 5970] [-Links L] [-OutName cap]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string[]]$Tags,
  [int]$Port = 5980, [string[]]$Links = @("L"), [int]$CapMin = 18, [string]$Prof = "", [string]$OutName = "cap", [string]$Views = "pre,on,nogold", [int]$SrvPid = 0, [string]$Shoot = "")
# -Links A_4,L arrives as an array through perf_lock's Invoke-Expression; one comma string from here on.
$LinkStr = ($Links | ForEach-Object { $_ -split "," } | Where-Object { $_ }) -join ","
$here = $PSScriptRoot
$k = Join-Path $here "..\..\K1456"
$out = Join-Path $here "out\$OutName"; New-Item -ItemType Directory -Force $out | Out-Null
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1745b-prof-cap-$(Get-Date -Format HHmmss)" }
$Tags = @($Tags | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$names = @($Tags | ForEach-Object { ($_ -split "=", 2)[0] })
# Named masks, screenshot px (DSF 2), end exclusive: the start marker's colored dot (its ring takes the thread's
# section color at the fabric renderer's last unpinned update, K98 sectionColorAt; K390's flip).
$MASKS = @{ A_4 = "start-dot:478,58,574,155"; L = "start-dot:472,103,520,151"; D_1 = "start-dot:473,91,535,152" }
if (-not $SrvPid -and (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) { "port $Port busy: refused"; exit 2 }
# -SrvPid: a serve_multi.mjs the caller started on -Port (shared by parallel captures; the caller stops it)
$srv = if ($SrvPid) { Get-Process -Id $SrvPid } else { Start-Process node -ArgumentList (@((Join-Path $k "s1\serve_multi.mjs"), "$Port", $Root) + $Tags) -PassThru -WindowStyle Hidden }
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
  $env:LINKS = $LinkStr; $env:PRELOAD = "1"
  $log = Join-Path $out "cap$(if ($Shoot) { "_" + ($Shoot -replace ',', '') }).log"  # two -Shoot streams may share one dir
  $cap = Join-Path $here "cap_b.mjs"
  # -Shoot a,b: shoot only these tags (the others' stills and walk are already in the output dir); compare all
  $bases = @($names | Where-Object { -not $Shoot -or ($Shoot -split ",") -contains $_ } | ForEach-Object { "$_=http://localhost:$Port/$_" })
  $p = Start-Process -FilePath node -ArgumentList (@($cap, $out, $prof) + $bases) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
} finally {
  if (-not $SrvPid) { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
  $env:MASK = $null
}
foreach ($lk in ($LinkStr -split ",")) {
  $mk = $MASKS[$lk]; $mname = ($mk -split ":", 2)[0]; $mbox = if ($mk) { ($mk -split ":", 2)[1] } else { "" }
  foreach ($v in ($Views -split ",")) {
    $a = Join-Path $out "${lk}_$($names[0])_$v.png"
    foreach ($t in $names[1..($names.Count - 1)]) {
      $b = Join-Path $out "${lk}_${t}_$v.png"
      if (-not ((Test-Path $a) -and (Test-Path $b))) { "MISSING $lk $v $t"; continue }
      $env:MASK = ""; node (Join-Path $k "s6\pxcmp.mjs") $a $b "$lk $v $($names[0])-vs-$t"
      if ($mbox) { $env:MASK = $mbox; node (Join-Path $k "s6\pxcmp.mjs") $a $b "$lk $v $($names[0])-vs-$t masked($mname)"; $env:MASK = $null }
    }
  }
  if ($mbox) {
    $bx = $mbox -split ","; $pre = @($names | ForEach-Object { Join-Path $out "${lk}_${_}_pre.png" } | Where-Object { Test-Path $_ })
    if ($pre.Count) { node (Join-Path $k "s10\crop10.mjs") (Join-Path $out "${lk}_dot_$($names -join '-').png") ([int]$bx[0] - 30) ([int]$bx[1] - 30) ([int]$bx[2] + 30) ([int]$bx[3] + 30) @pre }
  }
}
if (-not $Prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
exit 0
