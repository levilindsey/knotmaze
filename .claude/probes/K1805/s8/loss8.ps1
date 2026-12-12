# K1805 s8 (loss8.ps1): loss8.mjs's cases on one build, in one perf-lock hold (the GPU churn of a forced loss would
# skew another agent's timing). Serves $env:TEMP\k1805s8-b\<Chg>\ at /s/, runs each case in turn (outputs in
# out\<Tag>\: <case>.json, <case>_{0_before,1_after,2_after,3_end}.png, run.txt).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s8 agent' -What 'loss8' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5983, [string]$Cases = 'destroy+uncaptured', [string]$Tag = 'loss',
  [string]$Query = '?daily=1&gfb=wgpu&snd=none')
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s8-b"
$log = "$O\run.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (-not (Test-Path "$B\$Chg\index.html")) { Log "no build $B\$Chg"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg") -PassThru -WindowStyle Hidden
$t0 = Get-Date
try {
  foreach ($c in @($Cases -split '[,+ ]' | Where-Object { $_ })) {
    Log "case $c"
    node "$K\loss8.mjs" "http://localhost:$Port/s/" $O $c $Query 2>&1 | ForEach-Object { Log "  $_" }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "loss end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
