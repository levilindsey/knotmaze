# K1604 s12: start (or stop) the stage's two preview servers: M = master (the branch's merge base with origin/master)
# on 5700, P = this branch's HEAD on 5701, each built into its own -Root. Refuses a busy port and checks that the
# listener is this preview. PIDs go to out/srv12.json; -Stop kills both trees.
#   pwsh srv12.ps1 [-MasterRef <c>] [-PortRef <c>]      pwsh srv12.ps1 -Stop
param([string]$MasterRef = '', [string]$PortRef = 'HEAD', [int]$PortM = 5700, [int]$PortP = 5701, [switch]$Stop)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
$state = Join-Path $out 'srv12.json'
function Kill-Tree([int]$id) { Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Kill-Tree $_.ProcessId }; Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
if ($Stop) {
  if (Test-Path $state) { foreach ($s in (Get-Content $state | ConvertFrom-Json)) { Kill-Tree ([int]$s.pid) } ; Remove-Item -LiteralPath $state }
  foreach ($port in $PortM, $PortP) { if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { "WARN port $port still listening" } }
  "servers stopped $(Get-Date -Format HH:mm:ss)"; exit 0
}
if (-not $MasterRef) { $MasterRef = (git -C $repo merge-base HEAD origin/master).Trim() }
New-Item -ItemType Directory -Force $out | Out-Null
$srv = @()
foreach ($b in @(@('M', $MasterRef, $PortM), @('P', $PortRef, $PortP))) {
  $tag, $ref, $port = $b; $sha = (git -C $repo rev-parse $ref).Trim()
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port $port busy" }
  $root = Join-Path $env:TEMP "knotmaze-K1604s12-$tag"; $log = Join-Path $out "preview12_$tag.log"
  $p = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $repo 'scripts/preview.ps1'), '-Port', "$port", '-Ref', $sha, '-Root', $root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $srv += [pscustomobject]@{ tag = $tag; sha = $sha; port = $port; root = $root; pid = $p.Id }
}
$srv | ConvertTo-Json | Set-Content -Encoding utf8 $state
foreach ($s in $srv) {
  $t0 = Get-Date; $ready = $false
  while (((Get-Date) - $t0).TotalSeconds -lt 900) {
    if (-not (Get-Process -Id $s.pid -ErrorAction SilentlyContinue)) { throw "preview $($s.tag) exited" }
    try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$($s.port)/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch { Start-Sleep -Seconds 3 }
  }
  if (-not $ready) { throw "preview $($s.tag) not ready" }
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not this preview: $cmd" }
  "preview $($s.tag) $($s.sha.Substring(0, 9)) on $($s.port) ready $(Get-Date -Format HH:mm:ss)"
}
