# K1745 b: the pinned-burn-FX fire control (master vs master): shoots a2 into end_c_firepin with FXPIN=1, replaying
# hold1's walk, and compares it with hold1b's pinned a. Call through perf_lock.ps1.
param([string]$Master = "e7d43c614", [int]$Port = 5961, [int]$CapMin = 8)
$here = $PSScriptRoot
$R = Join-Path $env:TEMP "k1745b-bld"
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $R, "a=$Master", "a2=$Master") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $env:PF = "0"; $env:FXPIN = "1"
  $prof = Join-Path $env:TEMP "k1745b-prof-ctlfire-$(Get-Date -Format HHmmss)"
  & (Join-Path $here "cap_b.ps1") -Root $R -Tags "a=$Master,a2=$Master" -Port $Port -SrvPid $srv.Id -Links fire -OutName end_c_firepin -Prof $prof -CapMin $CapMin -Shoot a2
} finally {
  $env:PF = $null; $env:FXPIN = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
exit 0
