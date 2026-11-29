# K1604 s16: run14t.ps1 for master (origin/master) and stage 16, ports 5720/5721 (the ones the capture profiles were warmed on), roots knotmaze-K1604s16-t*, outputs draw16_*/gw16_*.
# K1604 s14: the timings. Serves master now and stage 14 (scripts/preview.ps1, own roots, ports 5710 and 5711, the
# ports the capture profiles were warmed on), proves each listener serves its build, copies the warmed capture
# profiles (out/profM1, out/profS1) to out/tprofM, out/tprofS, then runs s13's draw13 (the tier's first draw on a warm
# load, 40 s) once per build and s13's gw (gwMs and builds per 30 s on A_4) alternating M S M S. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s14" -What "K1604 s14 timings" -Cmd "& '<this>'"
param([string]$RefM = 'origin/master', [Parameter(Mandatory)][string]$RefS, [int]$PortM = 5720, [int]$PortS = 5721, [string]$Steps = 'draw,gw')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'; $s13 = Join-Path $here '..\s13'
$srv = @()
function Start-Srv($ref, $port, $tag) {
  $sha = (git -C $repo rev-parse $ref).Trim(); $root = Join-Path $env:TEMP "knotmaze-K1604s16-$tag"
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port $port is busy" }
  $log = Join-Path $out "preview_$tag.log"
  $p = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $repo 'scripts/preview.ps1'), '-Port', "$port", '-Ref', $sha, '-Root', $root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  [pscustomobject]@{ p = $p; sha = $sha; root = $root; port = $port; log = $log }
}
function Wait-Srv($s) {
  $deadline = (Get-Date).AddSeconds(900)
  while ((Get-Date) -lt $deadline) {
    if ($s.p.HasExited) { throw "preview $($s.sha) exited; see $($s.log)" }
    try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$($s.port)/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { break } } catch { Start-Sleep -Seconds 5 }
  }
  $conn = Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not this run's preview: $cmd" }
  if ((Get-Content $s.log -Raw) -notmatch "Serving $($s.sha.Substring(0, 7))") { throw "preview log does not serve $($s.sha)" }
  "preview $($s.sha) on $($s.port) ready $(Get-Date -Format HH:mm:ss)"
}
try {
  $srv += Start-Srv $RefM $PortM 'tM'; $srv += Start-Srv $RefS $PortS 'tS'
  foreach ($s in $srv) { Wait-Srv $s }
  foreach ($t in 'M', 'S') {
    $dst = Join-Path $out "tprof$t"
    if (-not (Test-Path $dst)) { Copy-Item (Join-Path $out "prof${t}1") $dst -Recurse }
  }
  New-Item -ItemType Directory (Join-Path $s13 'out') -Force | Out-Null
  $pm = Join-Path $out 'tprofM'; $ps = Join-Path $out 'tprofS'
  if ($Steps -match 'draw') {
    & (Join-Path $s13 'run13d.ps1') -Jobs @("m16|$pm|$PortM", "s16|$ps|$PortS") 2>&1
    foreach ($t in 'm16', 's16') { $f = Join-Path $s13 "out\draw13_$t.json"; if (Test-Path $f) { Move-Item $f (Join-Path $out "draw16_$t.json") -Force } }
  }
  if ($Steps -match 'gw') {
    & (Join-Path $s13 'run13b.ps1') -Jobs @("m16|$pm|$PortM", "s16|$ps|$PortS", "m16|$pm|$PortM", "s16|$ps|$PortS") -Steps gw 2>&1
    foreach ($f in Get-ChildItem (Join-Path $s13 'out') -Filter 'gw13_*_*.json' | Where-Object { $_.Name -match '_(m16|s16)\.json$' }) { Move-Item $f.FullName (Join-Path $out ($f.Name -replace '^gw13_', 'gw16_')) -Force }
  }
  "RUN16T DONE $(Get-Date -Format HH:mm:ss)"
} finally {
  foreach ($s in $srv) { if (-not $s.p.HasExited) { taskkill /T /F /PID $s.p.Id 2>$null | Out-Null } }
  Start-Sleep -Seconds 3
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
