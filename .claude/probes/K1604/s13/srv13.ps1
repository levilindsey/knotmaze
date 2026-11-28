# K1604 s13: serve an already-built dist folder with `vite preview` (this worktree's vite), or stop one / all.
# Refuses a busy port and checks that the listener is this preview. State: out/srv13.json (tag, dir, port, pid).
#   pwsh srv13.ps1 -Tag P -Dir <dist dir> -Port 5705      pwsh srv13.ps1 -Stop [-Tag P]
#   pwsh srv13.ps1 -Tag X -Build <outDir> -Port 5706      (builds this worktree's tree into <outDir> first)
param([string]$Tag = '', [string]$Dir = '', [string]$Build = '', [int]$Port = 0, [switch]$Stop)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
$state = Join-Path $out 'srv13.json'
function Kill-Tree([int]$id) { Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Kill-Tree $_.ProcessId }; Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
$all = @(); if (Test-Path $state) { $all = @(Get-Content $state | ConvertFrom-Json) }
if ($Stop) {
  $keep = @(); foreach ($s in $all) { if (-not $Tag -or $s.tag -eq $Tag) { Kill-Tree ([int]$s.pid); "stopped $($s.tag) :$($s.port)" } else { $keep += $s } }
  ConvertTo-Json @($keep) | Set-Content -Encoding utf8 $state; exit 0
}
if ($Port -lt 5705 -or $Port -gt 5709) { throw "port $Port outside 5705-5709" }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port busy" }
if ($Build) {
  if (-not $Build.StartsWith($env:TEMP) -and -not $Build.StartsWith($out)) { throw "build dir must be under TEMP or out/" }
  Push-Location $repo; try { npx vite build --outDir $Build --emptyOutDir 2>&1 | Select-Object -Last 2; if ($LASTEXITCODE -ne 0) { throw 'build failed' } } finally { Pop-Location }
  $Dir = $Build
}
if (-not (Test-Path (Join-Path $Dir 'index.html'))) { throw "no index.html in $Dir" }
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out "srv13_$Tag.log"
$p = Start-Process pwsh -WorkingDirectory $repo -ArgumentList @('-NoProfile', '-Command', "npx vite preview --outDir '$Dir' --port $Port --strictPort") -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
$all = @($all | Where-Object { $_.tag -ne $Tag }) + [pscustomobject]@{ tag = $Tag; dir = $Dir; port = $Port; pid = $p.Id }
ConvertTo-Json @($all) | Set-Content -Encoding utf8 $state
$t0 = Get-Date
while (((Get-Date) - $t0).TotalSeconds -lt 120) {
  try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { break } } catch { Start-Sleep -Seconds 1 }
}
$cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $Port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
if ($cmd -notlike "*vite*preview*" ) { throw "listener on $Port is not a vite preview: $cmd" }
$tree = Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)"
"preview $Tag on $Port ready $(Get-Date -Format HH:mm:ss) ($Dir)"
