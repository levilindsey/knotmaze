# K1643 s11 (copy of s9's): build two commits with scripts/preview.ps1 -BuildOnly and serve each with vite preview on its port
# (background, hidden), or stop the servers this script started. Run the build under the perf lock.
#   pwsh serve.ps1 -Refs 61f4a451b,004dc1dce -Ports 5852,5853      # build + serve; pids to out/servers.json
#   pwsh serve.ps1 -Stop                                            # kill them (and their children)
param([string]$Refs = '', [string]$Ports = '', [string]$Root = (Join-Path $env:TEMP 'k1643s11p'), [switch]$Stop, [switch]$DryRun)
$ErrorActionPreference = 'Stop'
# pwsh -File passes "a,b" as one string: split it here (new names: the params keep their [string] type).
$refList = @($Refs -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
$portList = @($Ports -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ } | ForEach-Object { [int]$_ })
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$state = Join-Path $here 'out\servers.json'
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
if ($refList.Count -ne $portList.Count) { throw 'one port per ref' }
if ($DryRun) { "refs $($refList -join ' ') ports $($portList -join ' ')"; return }
foreach ($p in $portList) {
  if (Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue) { throw "port $p is busy" }
}
$servers = @()
for ($n = 0; $n -lt $refList.Count; $n++) {
  $sha = (git -C $repo rev-parse $refList[$n]).Trim()
  $short = $sha.Substring(0, 9)
  & pwsh -NoProfile -File (Join-Path $repo 'scripts\preview.ps1') -Ref $refList[$n] -Root $Root -BuildOnly | Select-Object -Last 2
  $out = Get-ChildItem $Root -Directory | Where-Object { $sha.StartsWith($_.Name) -or $_.Name.StartsWith($short) } | Select-Object -First 1
  if (-not $out) { throw "no build for $sha under $Root" }
  $stamp = Select-String -Path (Join-Path $out.FullName 'assets\*.js') -Pattern $sha.Substring(0, 7) -SimpleMatch -List | Select-Object -First 1
  if (-not $stamp) { throw "build $($out.FullName) does not carry $($sha.Substring(0, 7))" }
  $log = Join-Path $here "out\serve_$($portList[$n]).log"
  $vite = Join-Path $repo 'node_modules\vite\bin\vite.js'
  $p = Start-Process -FilePath node -ArgumentList @($vite, 'preview', '--outDir', $out.FullName, '--port', $portList[$n], '--strictPort') -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $servers += [pscustomobject]@{ port = $portList[$n]; pid = $p.Id; ref = $sha; out = $out.FullName }
}
New-Item -ItemType Directory -Force (Split-Path $state) | Out-Null
$servers | ConvertTo-Json | Set-Content $state
foreach ($s in $servers) {
  $ok = $false
  for ($t = 0; $t -lt 60 -and -not $ok; $t++) {
    try { $r = Invoke-WebRequest "http://localhost:$($s.port)/" -UseBasicParsing -TimeoutSec 2; $ok = $r.StatusCode -eq 200 } catch { Start-Sleep -Milliseconds 500 }
  }
  $own = (Get-NetTCPConnection -State Listen -LocalPort $s.port -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  "serving :$($s.port) ref $($s.ref.Substring(0, 9)) pid $($s.pid) listener $own up $ok out $($s.out)"
  if (-not $ok -or $own -ne $s.pid) { throw "port $($s.port): not our listener" }
}
