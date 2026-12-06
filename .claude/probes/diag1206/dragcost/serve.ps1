# diag1206 dragcost (copy of ../../K1643s12/serve.ps1, ports 5910/5911): build this worktree (= origin/master, src untouched) twice - minified (timings) and --minify false
# (readable CPU profiles, as s1's builds/nomin) - and serve each with vite preview, or stop those servers.
#   pwsh serve.ps1 [-Build]          # (build first, then) serve min on 5910, nomin on 5911; pids to out\servers.json
#   pwsh serve.ps1 -Stop             # kill them (and their children)
param([switch]$Build, [switch]$Stop, [string]$Root = (Join-Path $env:TEMP 'diagdragcost'))
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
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
$sha = (git -C $repo rev-parse HEAD).Trim().Substring(0, 9)
$builds = @(@{ name = 'min'; port = 5910; args = @() }, @{ name = 'nomin'; port = 5911; args = @('--minify', 'false') })
New-Item -ItemType Directory -Force $Root | Out-Null
foreach ($b in $builds) {
  if (Get-NetTCPConnection -State Listen -LocalPort $b.port -ErrorAction SilentlyContinue) { throw "port $($b.port) is busy" }
  $dir = Join-Path $Root $b.name
  if ($Build) {
    "$(Get-Date -Format HH:mm:ss) build $($b.name) -> $dir"
    Push-Location $repo
    try { & node $vite build --outDir $dir --emptyOutDir @($b.args) *> (Join-Path $Root "build_$($b.name).log") } finally { Pop-Location }
    if ($LASTEXITCODE) { throw "build $($b.name) failed ($LASTEXITCODE)" }
  }
  $stamp = Select-String -Path (Join-Path $dir 'assets\*.js') -Pattern $sha.Substring(0, 7) -SimpleMatch -List | Select-Object -First 1
  if (-not $stamp) { throw "build $dir does not carry $sha" }
}
New-Item -ItemType Directory -Force (Split-Path $state) | Out-Null
$servers = @()
foreach ($b in $builds) {
  $dir = Join-Path $Root $b.name
  $log = Join-Path $here "out\serve_$($b.port).log"
  $p = Start-Process -FilePath node -ArgumentList @($vite, 'preview', '--outDir', $dir, '--port', $b.port, '--strictPort') -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $servers += [pscustomobject]@{ port = $b.port; pid = $p.Id; build = $b.name; ref = $sha; out = $dir }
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
