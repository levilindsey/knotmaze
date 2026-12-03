# K1682 s1: serve the two builds with vite preview, or stop those servers.
#   pwsh serve.ps1          # 5850 master (2bc4dc994), 5851 pre-s14 (182a1a6a4), from $env:TEMP\k1682p\<ref>
#   pwsh serve.ps1 -Branch <sha>   # 5850 master, 5852 the branch build in $env:TEMP\k1682p\<sha> (stage 2)
#   pwsh serve.ps1 -Stop    # kill them (and their children)
# Builds are made by build.ps1 (a detached worktree per ref; node_modules junction, removed with .Delete()).
param([switch]$Stop, [string]$Root = (Join-Path $env:TEMP 'k1682p'), [string]$Branch = '')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$state = Join-Path $here 'out\servers.json'
$vite = Join-Path $repo 'node_modules\vite\bin\vite.js'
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
$builds = @(
  @{ name = 'master'; port = 5850; sha = '2bc4dc994' },
  @{ name = 'pre14'; port = 5851; sha = '182a1a6a4' }
)
# K1682 s2: -Branch <sha> serves master and that build (5852) instead of master and pre14
if ($Branch) { $builds = @($builds[0], @{ name = 'branch'; port = 5852; sha = $Branch }) }
foreach ($b in $builds) {
  if (Get-Listener $b.port) { throw "port $($b.port) is busy" }
  $dir = Join-Path $Root $b.sha
  $stamp = Select-String -Path (Join-Path $dir 'assets\*.js') -Pattern $b.sha.Substring(0, 7) -SimpleMatch -List | Select-Object -First 1
  if (-not $stamp) { throw "build $dir does not carry $($b.sha)" }
}
New-Item -ItemType Directory -Force (Split-Path $state) | Out-Null
$servers = @()
foreach ($b in $builds) {
  $dir = Join-Path $Root $b.sha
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
  # the served page's script carries the ref
  $html = (Invoke-WebRequest "http://localhost:$($s.port)/" -UseBasicParsing).Content
  $js = [regex]::Match($html, 'assets/index-[^"]+\.js').Value
  $body = (Invoke-WebRequest "http://localhost:$($s.port)/$js" -UseBasicParsing).Content
  if (-not $body.Contains($s.ref.Substring(0, 7))) { throw "port $($s.port): served script does not carry $($s.ref)" }
  "  served $js carries $($s.ref)"
}
