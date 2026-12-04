# K1688 s1 (from K1604 s17's run17.ps1): master (-RefB) and this branch (-RefA) in one perf-lock hold. Serves both
# (scripts/preview.ps1, roots $env:TEMP\knotmaze-K1688s1-<tag>, ports 5870/5871), proves each listener serves its
# build, warms out/prof1 on both builds (cap18 WARM=1 on A_3, D_1), then captures:
#   b   master, gapLook at its default (background); each maze's first gf hash is its target
#   a   this branch, background, pinned to b's views and hashes (must be 0 px against b)
#   ar  this branch again on -RepMazes, pinned to b (the same-build pair; must be 0 px against a)
#   va, vb, vc  this branch with &gsh=shadow&gsv=a|b|c, pinned to b (the page's variants)
# then the pass time (passms.mjs) on a copy of prof1: background and the three variants on A_4 and L, alternating.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1688 s1" -What "K1688 s1 caps+pass" -Cmd "& '<this>' -RefB 6f3c891cb -RefA <sha>"
param([Parameter(Mandatory)][string]$RefB, [Parameter(Mandatory)][string]$RefA,
      [int]$PortB = 5870, [int]$PortA = 5871, [string]$RepMazes = 'A_3,A_4', [string]$Steps = 'warm,b,a,rep,var,pass',
      [string]$Streams = 'A_3,A_4;D_1,L', [string]$VarStreams = 'A_4,A_3;D_1,L', [int]$Rounds = 2)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
New-Item -ItemType Directory $out -Force | Out-Null
$cap = Join-Path $here 'cap18.ps1'
$srv = @()
function Start-Srv($ref, $port, $tag) {
  $sha = (git -C $repo rev-parse $ref).Trim(); $root = Join-Path $env:TEMP "knotmaze-K1688s1-$tag"
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port $port is busy" }
  $log = Join-Path $out "preview_$tag.log"
  $p = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $repo 'scripts/preview.ps1'), '-Port', "$port", '-Ref', $sha, '-Root', $root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  [pscustomobject]@{ p = $p; sha = $sha; root = $root; port = $port; log = $log }
}
function Wait-Srv($s) {
  $deadline = (Get-Date).AddSeconds(900); $ok = $false
  while ((Get-Date) -lt $deadline) {
    if ($s.p.HasExited) { throw "preview $($s.sha) exited; see $($s.log)" }
    try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$($s.port)/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ok = $true; break } } catch { Start-Sleep -Seconds 5 }
  }
  if (-not $ok) { throw "preview $($s.sha) not ready in 900 s" }
  $conn = Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not this run's preview: $cmd" }
  if ((Get-Content $s.log -Raw) -notmatch "Serving $($s.sha.Substring(0, 7))") { throw "preview log does not serve $($s.sha)" }
  "preview $($s.sha) on $($s.port) ready $(Get-Date -Format HH:mm:ss)"
}
function Run-Streams($port, $tag, $pinFrom, $hashFrom, $streams, $extra) {
  $i = 0
  $jobs = foreach ($s in ($streams -split ';')) {
    $i++
    $a = @('-NoProfile', '-File', $cap, '-Port', $port, '-Tag', $tag, '-Mazes', $s, '-Prof', "out\prof$i", '-OutRoot', $out, '-HashFrom', $hashFrom)
    if ($pinFrom) { $a += @('-PinFrom', $pinFrom) }
    if ($extra) { $a += @('-Extra', $extra) }
    Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "cap_${tag}_$i.log")
  }
  $jobs | Wait-Process
  "== $tag captured $(Get-Date -Format HH:mm:ss)"
}
try {
  $sb = Start-Srv $RefB $PortB 'b'; $srv += $sb; $sa = Start-Srv $RefA $PortA 'a'; $srv += $sa
  Wait-Srv $sb; Wait-Srv $sa
  $env:FRAME_TIMEOUT_MS = '480000'
  if ($Steps -match 'warm') {
    # first: does each build's gf compile and draw (a shader error otherwise costs every capture its 480 s wait)
    $q3 = '3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&bgs=0&fw=0&snd=none&phw=0&prp=off'
    foreach ($w in @(@($PortB, ''), @($PortA, '&gsh=shadow&gsv=b'))) {
      "== glchk $($w[0]) $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $here 'glchk.mjs') (Join-Path $here 'out\prof1') "http://localhost:$($w[0])/?$q3$($w[1])" 420 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(1500, "$_".Length)) }
      if ($LASTEXITCODE -ne 0) { throw "glchk failed on port $($w[0]) (exit $LASTEXITCODE)" }
      Start-Sleep -Seconds 3
    }
    # one warm profile for both builds (Chrome's program cache is keyed by shader source), then copies
    $env:WARM = '1'
    foreach ($w in @(@($PortB, 'warm_b'), @($PortA, 'warm_a'))) {
      "== $($w[1]) prof1 $(Get-Date -Format HH:mm:ss)"
      & pwsh -NoProfile -File $cap -Port $w[0] -Tag $w[1] -Mazes 'A_3,D_1' -Prof 'out\prof1' -OutRoot $out -HashFrom none 2>&1 | Select-Object -Last 2
      Start-Sleep -Seconds 3
    }
    $env:WARM = $null
    foreach ($i in 2..([Math]::Max(2, ($Streams -split ';').Count))) {
      $pd = Join-Path $out "prof$i"; if (Test-Path $pd) { Get-ChildItem $pd -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue | ForEach-Object { $_.Delete() }; Remove-Item -LiteralPath $pd -Recurse -Force }
      Copy-Item (Join-Path $out 'prof1') $pd -Recurse
      Get-ChildItem $pd -Force -Filter 'Singleton*' | ForEach-Object { [System.IO.File]::Delete($_.FullName) }
    }
  }
  if ($Steps -match '\bb\b') { Run-Streams $PortB 'b' '' 'none' $Streams '' }
  if ($Steps -match '\ba\b') { Run-Streams $PortA 'a' 'b' 'b' $Streams '' }
  if ($Steps -match 'rep') {
    "== rep $(Get-Date -Format HH:mm:ss)"
    & pwsh -NoProfile -File $cap -Port $PortA -Tag 'ar' -Mazes $RepMazes -Prof 'out\prof1' -OutRoot $out -PinFrom b -HashFrom b 2>&1 | Select-Object -Last 4
  }
  if ($Steps -match 'var') {
    foreach ($v in 'a', 'b', 'c') { Run-Streams $PortA "v$v" 'b' 'b' $VarStreams "&gsh=shadow&gsv=$v" }
  }
  $env:FRAME_TIMEOUT_MS = $null
  if ($Steps -match 'pass') {
    $tp = Join-Path $out 'tprof'; if (-not (Test-Path $tp)) { Copy-Item (Join-Path $out 'prof1') $tp -Recurse; Get-ChildItem $tp -Force -Filter 'Singleton*' | ForEach-Object { [System.IO.File]::Delete($_.FullName) } }
    $tail = '&xp=off&am=instant&gfh=1&rp=gf&bgs=0&fw=0&snd=none&phw=0&prp=off'
    $mz = @{ 'A4' = "4.FGH1HtvQeDjm6e4BII$tail"; 'L' = "3.FCBQ1H6L4-6NPbeg8HHN09w$tail" }
    $env:SEC = '10'
    foreach ($k in 'A4', 'L') {
      $u = "http://localhost:$PortA/?$($mz[$k])"
      "== pass $k $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $here 'passms.mjs') $tp (Join-Path $out "pass18_$k.json") $Rounds "bg=$u" "va=$u&gsh=shadow&gsv=a" "vb=$u&gsh=shadow&gsv=b" "vc=$u&gsh=shadow&gsv=c" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(500, "$_".Length)) }
    }
    $env:SEC = $null
  }
  "RUN18 DONE $(Get-Date -Format HH:mm:ss)"
} finally {
  $env:WARM = $null; $env:FRAME_TIMEOUT_MS = $null; $env:SEC = $null
  foreach ($s in $srv) { if (-not $s.p.HasExited) { taskkill /T /F /PID $s.p.Id 2>$null | Out-Null } }
  Start-Sleep -Seconds 3
  # a killed preview.ps1 never runs its finally: unlink every junction under the root before the recursive delete
  foreach ($s in $srv) {
    if (Test-Path $s.root) {
      Get-ChildItem $s.root -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue | ForEach-Object { $_.Delete() }
      if (-not (Get-ChildItem $s.root -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue)) { Remove-Item -LiteralPath $s.root -Recurse -Force -ErrorAction SilentlyContinue }
    }
  }
  git -C $repo worktree prune 2>$null | Out-Null
  "previews stopped $(Get-Date -Format HH:mm:ss)"
}
$global:LASTEXITCODE = 0
