# K1805 s9d (lossrv9d.ps1): lossrv9d.mjs on two builds, alternated (m = the base, s = the change), in one perf-lock
# hold (a forced loss churns the GPU). Builds from $env:TEMP\k1805s7-b. Out: s9d\out\<Tag>\ (loads.txt, <id>.json).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s9d agent' -What 'lossrv9d' -Cmd "& '<this>' -Chg <sha> -Base <sha>"
param([Parameter(Mandatory)][string]$Chg, [Parameter(Mandatory)][string]$Base, [int]$Port = 5992, [int]$Rounds = 3,
  [string]$Tag = 'lossrv', [string]$Query = '?daily=1&gfb=wgpu&snd=none')
$O = Join-Path $PSScriptRoot "out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = Join-Path $env:TEMP 'k1805s7-b'
$log = Join-Path $O 'loads.txt'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
foreach ($c in @($Chg, $Base)) { if (-not (Test-Path "$B\$c\index.html")) { Log "no build $B\$c"; exit 2 } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Chg", "m=$Base") -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
try {
  Log "lossrv start chg $Chg base $Base rounds $Rounds query $Query"
  for ($r = 1; $r -le $Rounds; $r++) {
    $order = if ($r % 2) { @('m', 's') } else { @('s', 'm') }
    foreach ($k in $order) {
      $id = "${k}_r$r"
      $line = node (Join-Path $PSScriptRoot 'lossrv9d.mjs') "http://localhost:$Port/$k/" (Join-Path $O "$id.json") $Query 2>&1 | Select-Object -Last 1
      Log "$id | $line"
    }
  }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "lossrv end"
}
exit 0
