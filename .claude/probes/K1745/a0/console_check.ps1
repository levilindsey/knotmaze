# K1745 a0: serve master (m) and the branch (b) on one port and load ?1, ?1&rp=sdf, ?1&gln=1 and ?1&gln=0 as written
# on each, printing console errors and warnings. Run it through scripts/perf_lock.ps1.
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$M, [Parameter(Mandatory)][string]$B, [Parameter(Mandatory)][string]$Prof, [int]$Port = 5991)
$here = $PSScriptRoot
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $Root, "m=$M", "b=$B") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $own -or $own.OwningProcess -ne $srv.Id) { "port $Port listener is not this server: refused"; exit 2 }
  $u = "http://localhost:$Port"
  $urls = foreach ($t in "m", "b") { foreach ($q in "1", "1&rp=sdf", "1&gln=1", "1&gln=0") { "$u/$t/?$q" } }
  & node (Join-Path $here "console_check.mjs") $Prof @urls 2>&1
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
