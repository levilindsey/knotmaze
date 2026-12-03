# K1604 s17: before (-RefB) and after (-RefA) in one perf-lock hold. Serves both (scripts/preview.ps1, roots
# $env:TEMP\knotmaze-K1604s17-<tag>, ports 5850/5851), proves each listener serves its build, warms out/prof1..3 on the
# before build (cap17 WARM=1 on A_3, D_1), captures the before set (-TagB, views and hashes from m0 where it has them,
# else each maze's first hash), the after set pinned to the before set's views and hashes (-TagA), a same-build repeat
# of the after build on -RepMazes (-TagA + 'r'), then gwms12 (gap-window cost on A_4, 30 s) B A B A on a copy of prof1.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s17" -What "K1604 s17 caps+gw" -Cmd "& '<this>' -RefB d2f8e1513 -RefA <sha>"
param([Parameter(Mandatory)][string]$RefB, [Parameter(Mandatory)][string]$RefA, [string]$TagB = 'b17', [string]$TagA = 'a17',
      [int]$PortB = 5850, [int]$PortA = 5851, [string]$RepMazes = 'A_3,A_4', [string]$Steps = 'warm,b,a,rep,gw',
      [string]$Streams = 'A_3,A_5,A_7,A_c,A_d,L;A_4,A_6,A_a,D_1,D_2,D_3;D_4,D_5,D_6,D_7,D_8,D_9,D_a')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
New-Item -ItemType Directory $out -Force | Out-Null
$cap = Join-Path $here 'cap17.ps1'
$srv = @()
function Start-Srv($ref, $port, $tag) {
  $sha = (git -C $repo rev-parse $ref).Trim(); $root = Join-Path $env:TEMP "knotmaze-K1604s17-$tag"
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
function Run-Streams($port, $tag, $pinFrom, $hashFrom, $streams) {
  $i = 0
  $jobs = foreach ($s in ($streams -split ';')) {
    $i++
    $a = @('-NoProfile', '-File', $cap, '-Port', $port, '-Tag', $tag, '-Mazes', $s, '-Prof', "out\prof$i", '-OutRoot', $out, '-PinFrom', $pinFrom, '-HashFrom', $hashFrom)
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
    # one warm (prof1), then copies: Chrome's program cache is keyed by shader source, not port or profile path
    $env:WARM = '1'
    "== warm prof1 $(Get-Date -Format HH:mm:ss)"
    & pwsh -NoProfile -File $cap -Port $PortB -Tag 'warm_1' -Mazes 'A_3,D_1' -Prof 'out\prof1' -OutRoot $out 2>&1 | Select-Object -Last 2
    $env:WARM = $null
    Start-Sleep -Seconds 3
    foreach ($i in 2..(($Streams -split ';').Count)) {
      $pd = Join-Path $out "prof$i"; if (Test-Path $pd) { Remove-Item -LiteralPath $pd -Recurse -Force }
      Copy-Item (Join-Path $out 'prof1') $pd -Recurse
      Get-ChildItem $pd -Force -Filter 'Singleton*' | ForEach-Object { [System.IO.File]::Delete($_.FullName) }
    }
  }
  if ($Steps -match '\bb\b') { Run-Streams $PortB $TagB 'm0' 'm0' $Streams }
  if ($Steps -match '\ba\b') { Run-Streams $PortA $TagA $TagB $TagB $Streams }
  if ($Steps -match 'rep') {
    "== rep $(Get-Date -Format HH:mm:ss)"
    & pwsh -NoProfile -File $cap -Port $PortA -Tag "${TagA}r" -Mazes $RepMazes -Prof 'out\prof1' -OutRoot $out -PinFrom $TagB -HashFrom $TagB 2>&1 | Select-Object -Last 4
  }
  $env:FRAME_TIMEOUT_MS = $null
  if ($Steps -match 'gw') {
    $tp = Join-Path $out 'tprof'; if (-not (Test-Path $tp)) { Copy-Item (Join-Path $out 'prof1') $tp -Recurse }
    $q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
    $env:SEC = '30'; $k = 0
    foreach ($j in @(@($TagB, $PortB), @($TagA, $PortA), @($TagB, $PortB), @($TagA, $PortA))) {
      $k++; "== gw $k $($j[0]) $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $repo '.claude/probes/K1604/s12/gwms12.mjs') $tp (Join-Path $out "gw17_${k}_$($j[0]).json") "http://localhost:$($j[1])/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(400, "$_".Length)) }
    }
    $env:SEC = $null
  }
  "RUN17 DONE $(Get-Date -Format HH:mm:ss)"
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
