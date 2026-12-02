# K1643 s13: s12's serve.ps1 for the A/B: build master (the reference checkout, env-free) and this worktree, both
# minified, and serve master on 5850 and the branch on 5851 (vite preview), or stop them.
#   pwsh serve13.ps1 [-Build]     # (build first, then) serve; pids to out\servers.json
#   pwsh serve13.ps1 -Stop
param([switch]$Build, [switch]$Stop, [string]$Root = (Join-Path $env:TEMP 'k1643s13p'),
      [string]$Master = (Join-Path $PSScriptRoot '..\..\..\..\k1643-s13m'))
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$mrepo = (Resolve-Path $Master).Path
$state = Join-Path $here 'out\servers.json'
$vite = Join-Path $repo 'node_modules\vite\bin\vite.js'
function Kill-Tree([int]$id) {
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Kill-Tree $_.ProcessId }
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
}
if ($Stop) {
  if (Test-Path $state) {
    foreach ($s in (Get-Content $state -Raw | ConvertFrom-Json)) { "stop :$($s.port) pid $($s.pid)"; Kill-Tree $s.pid }
    Remove-Item $state
  }
  return
}
$builds = @(@{ name = 'm'; port = 5850; src = $mrepo }, @{ name = 'b'; port = 5851; src = $repo })
New-Item -ItemType Directory -Force $Root | Out-Null
foreach ($b in $builds) {
  if (Get-NetTCPConnection -State Listen -LocalPort $b.port -ErrorAction SilentlyContinue) { throw "port $($b.port) is busy" }
  $dir = Join-Path $Root $b.name
  $sha = (git -C $b.src rev-parse HEAD).Trim().Substring(0, 7)
  $dirty = git -C $b.src status --porcelain --untracked-files=no
  if ($dirty) { throw "$($b.src) has tracked changes: $dirty" }
  if ($Build) {
    "$(Get-Date -Format HH:mm:ss) build $($b.name) ($sha) -> $dir"
    Push-Location $b.src
    try { & node $vite build --outDir $dir --emptyOutDir *> (Join-Path $Root "build_$($b.name).log") } finally { Pop-Location }
    if ($LASTEXITCODE) { throw "build $($b.name) failed ($LASTEXITCODE)" }
  }
  $stamp = Select-String -Path (Join-Path $dir 'assets\*.js') -Pattern $sha -SimpleMatch -List | Select-Object -First 1
  if (-not $stamp) { throw "build $dir does not carry $sha" }
  $b.sha = $sha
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
  $own = (Get-NetTCPConnection -State Listen -LocalPort $s.port -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  "serving :$($s.port) $($s.build) $($s.ref) pid $($s.pid) listener $own up $ok"
  if (-not $ok -or $own -ne $s.pid) { throw "port $($s.port): not our listener" }
}
