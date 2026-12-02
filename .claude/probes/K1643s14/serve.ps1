# K1643 s14: build base (978dad133, = master's src) and this branch, minified (timings, exactness) and
# --minify false (readable CPU profiles), and serve the four with vite preview, or stop those servers.
#   pwsh serve.ps1 [-Build]   # (build first, then) serve: 5853 base min, 5854 branch min, 5855 base nomin, 5856 branch nomin
#   pwsh serve.ps1 -Stop      # kill them (and their children)
#   pwsh serve.ps1 -RemoveBase  # unlink the base worktree's node_modules junction, then git worktree remove it
# The base builds from a detached worktree at ..\k1643-s14-base (node_modules junction to this one's).
param([switch]$Build, [switch]$Stop, [switch]$RemoveBase, [string]$BaseRef = '978dad133', [string]$Root = (Join-Path $env:TEMP 'k1643s14p'))
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$baseWt = Join-Path (Split-Path $repo) 'k1643-s14-base'
$state = Join-Path $here 'out\servers.json'
$vite = Join-Path $repo 'node_modules\vite\bin\vite.js'
# vite preview listens on [::1]; Get-NetTCPConnection did not report it here, netstat does.
function Get-Listener([int]$port) {
  $hit = netstat -ano | Select-String "LISTENING" | Where-Object { $_.Line -match "^\s*TCP\s+\S+:$port\s" } | Select-Object -First 1
  if ($hit) { [int](($hit.Line.Trim() -split '\s+')[-1]) } else { $null }
}
function Kill-Tree([int]$id) {
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Kill-Tree $_.ProcessId }
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
}
if ($Stop) {
  if (Test-Path $state) {
    foreach ($s in (Get-Content $state -Raw | ConvertFrom-Json)) { "stop :$($s.port) pid $($s.pid)"; Kill-Tree $s.pid }
    [System.IO.File]::Delete($state)
  }
  return
}
if ($RemoveBase) {
  $nm = Join-Path $baseWt 'node_modules'
  if (Test-Path $nm) { (Get-Item $nm -Force).Delete() }
  git -C $repo worktree remove $baseWt
  return
}
$branchSha = (git -C $repo rev-parse HEAD).Trim().Substring(0, 9)
if (-not (Test-Path $baseWt)) {
  git -C $repo worktree add --detach $baseWt $BaseRef | Out-Null
  New-Item -ItemType Junction -Path (Join-Path $baseWt 'node_modules') -Target (Join-Path $repo 'node_modules') | Out-Null
}
$baseSha = (git -C $baseWt rev-parse HEAD).Trim().Substring(0, 9)
$builds = @(
  @{ name = 'base_min'; port = 5853; src = $baseWt; sha = $baseSha; args = @() },
  @{ name = 'branch_min'; port = 5854; src = $repo; sha = $branchSha; args = @() },
  @{ name = 'base_nomin'; port = 5855; src = $baseWt; sha = $baseSha; args = @('--minify', 'false') },
  @{ name = 'branch_nomin'; port = 5856; src = $repo; sha = $branchSha; args = @('--minify', 'false') }
)
New-Item -ItemType Directory -Force $Root | Out-Null
foreach ($b in $builds) {
  if (Get-Listener $b.port) { throw "port $($b.port) is busy" }
  $dir = Join-Path $Root $b.name
  if ($Build) {
    "$(Get-Date -Format HH:mm:ss) build $($b.name) ($($b.sha)) -> $dir"
    Push-Location $b.src
    try { & node (Join-Path $b.src 'node_modules\vite\bin\vite.js') build --outDir $dir --emptyOutDir @($b.args) *> (Join-Path $Root "build_$($b.name).log") } finally { Pop-Location }
    if ($LASTEXITCODE) { throw "build $($b.name) failed ($LASTEXITCODE)" }
  }
  $stamp = Select-String -Path (Join-Path $dir 'assets\*.js') -Pattern $b.sha.Substring(0, 7) -SimpleMatch -List | Select-Object -First 1
  if (-not $stamp) { throw "build $dir does not carry $($b.sha)" }
}
New-Item -ItemType Directory -Force (Split-Path $state) | Out-Null
$servers = @()
foreach ($b in $builds) {
  $dir = Join-Path $Root $b.name
  $log = Join-Path $here "out\serve_$($b.port).log"
  $p = Start-Process -FilePath node -ArgumentList @($vite, 'preview', '--outDir', $dir, '--port', $b.port, '--strictPort') -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $servers += [pscustomobject]@{ port = $b.port; pid = $p.Id; build = $b.name; ref = $b.sha; out = $dir }
}
$servers | ConvertTo-Json | Set-Content $state
foreach ($s in $servers) {
  $ok = $false
  for ($t = 0; $t -lt 60 -and -not $ok; $t++) {
    try { $r = Invoke-WebRequest "http://localhost:$($s.port)/" -UseBasicParsing -TimeoutSec 2; $ok = $r.StatusCode -eq 200 } catch { Start-Sleep -Milliseconds 500 }
  }
  $own = Get-Listener $s.port
  "serving :$($s.port) $($s.build) $($s.ref) pid $($s.pid) listener $own up $ok"
  if (-not $ok -or $own -ne $s.pid) { throw "port $($s.port): not our listener" }
}
