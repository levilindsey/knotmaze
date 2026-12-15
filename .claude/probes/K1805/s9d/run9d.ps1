# K1805 s9d (run9d.ps1): rgba8unorm against bgra8unorm. Serves one build ($env:TEMP\k1805s7-b\<Chg>) and shoots each
# batch with same9d.mjs on tags wg (the link + gfb=wgpu: this machine's bgra8unorm canvas) and wgr (+ gfw=rgba: the
# canvas forced to rgba8unorm, Android's preferred format), then diff9d.mjs A=wg B=wgr per shot (expected: 0 px).
# Batches (s9c's run9c.ps1 scenes): base (A_4, the daily), ripw (the wave ripple held at t 0.35 s), plk (a visible
# pluck mid-way under the wave ripple), riph (the wave ripple over the head glow). Out: s9d\out\<OutName>.
# One Chrome profile, $env:TEMP\k1805s9d-prof-same9d, deleted by exact name at the end; the server is stopped.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s9d agent' -What 's9d rgba' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5991, [string]$Only = '', [string]$OutName = 'rgba_1',
  [string]$Tags = 'wg,wgr')
$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot "out\$OutName"
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out 'run9d.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
$B = Join-Path $env:TEMP 'k1805s7-b'
$prof = Join-Path $env:TEMP 'k1805s9d-prof-same9d'
$a4 = '4.FGH1HtvQeDjm6e4BII'
$batches = @(
  @{ id = 'base'; env = @{}; pairs = @("A_4=$a4", 'daily=daily=1') },
  @{ id = 'ripw'; env = @{ RIPPLE = 'wave:0.35' }; pairs = @("ripw=$a4") },
  @{ id = 'plk'; env = @{ RIPPLE = 'wave:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plk=$a4") },
  @{ id = 'riph'; env = @{ RIPPLE = 'wave:0.2:head' }; pairs = @("riph=$a4") }
)
$code = 0
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  if (-not (Test-Path "$B\$Chg\index.html")) { throw "no build $B\$Chg" }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Chg") `
    -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
  Start-Sleep -Seconds 1
  $names = @()
  foreach ($bt in $batches) {
    if ($Only -and ($Only -split '[, ]') -notcontains $bt.id) { continue }
    foreach ($k in @('RIPPLE', 'HIDE', 'UNDER', 'PLOV', 'PLUCK')) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
    $env:PROFILE = $prof
    $env:TAGS = $Tags
    foreach ($k in $bt.env.Keys) { Set-Item "Env:$k" $bt.env[$k] }
    Log "same9d $($bt.id) start"
    node (Join-Path $PSScriptRoot 'same9d.mjs') "http://localhost:$Port/s" $out @($bt.pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same9d.log')
    Log "same9d $($bt.id) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
    $names += @($bt.pairs | ForEach-Object { ($_ -split '=', 2)[0] })
  }
  $tl = @($Tags -split ',')
  $env:A = $tl[0]; $env:B = $tl[1]
  Log "diff9d A=$($env:A) B=$($env:B) $($names -join ' ')"
  node (Join-Path $PSScriptRoot 'diff9d.mjs') $out @names 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'diff9d.log')
} finally {
  foreach ($k in @('RIPPLE', 'HIDE', 'UNDER', 'PLOV', 'PLUCK', 'TAGS', 'PROFILE', 'A', 'B')) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code
