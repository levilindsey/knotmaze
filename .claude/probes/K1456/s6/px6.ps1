# K1456 S6: S5's px.ps1 (0 px at rest: A_4 + L fill, D_1 border; m, m2 = master again as the control, b) with both
# builds from one serve_multi.mjs port and an own profile (call through scripts/perf_lock.ps1).
#   & .\px6.ps1 -Root <builds> -M 350d66a48 -B a026474d0 [-Port 5976]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$M, [Parameter(Mandatory)][string]$B, [int]$Port = 5976, [string]$Only = "warm,fill,border", [string]$FillLinks = "A_4,L", [string]$Prof = "")
$here = $PSScriptRoot
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root, "m=$M", "b=$B") -PassThru -WindowStyle Hidden
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1456s6-prof-px-$(Get-Date -Format HHmmss)" }
try {
  Start-Sleep 2
  & (Join-Path $here "..\s5\px.ps1") -M "http://localhost:$Port/m" -B "http://localhost:$Port/b" -Prof $prof -Only $Only -FillLinks $FillLinks -CapMin 12
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
$global:LASTEXITCODE = 0
