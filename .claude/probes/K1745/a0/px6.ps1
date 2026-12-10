# K1745 a0 copy of K1456/s6/px6.ps1: master and the branch from one serve_multi.mjs port (5990), then this folder's
# px.ps1. Call the measured phases through scripts/perf_lock.ps1; warm runs outside the lock.
#   & .\px6.ps1 -Root <builds> -M 631462af9 -B <branch build> -Prof <profile dir> [-Only warm|fill|border|stale]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$M, [Parameter(Mandatory)][string]$B, [Parameter(Mandatory)][string]$Prof, [int]$Port = 5990, [string]$Only = "warm,fill,border", [string]$FillLinks = "A_4,L", [int]$CapMin = 12)
$here = $PSScriptRoot
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $Root, "m=$M", "b=$B") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  # the listener is this server, and each path serves its build (the stamp in index.html's assets is checked per shot)
  $own = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $own -or $own.OwningProcess -ne $srv.Id) { "port $Port listener is not this server: refused"; exit 2 }
  & (Join-Path $here "px.ps1") -M "http://localhost:$Port/m" -B "http://localhost:$Port/b" -Prof $Prof -Only $Only -FillLinks $FillLinks -CapMin $CapMin
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
