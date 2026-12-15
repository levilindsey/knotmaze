# K1805 s9c (run9c.ps1): s9b's run9b.ps1 on same9c.mjs (a hide both builds honour, a ripple over the head glow, a
# mid-pluck frame). Batches:
#   ripw / ripg      the wave / glint ripple held at t 0.35 s (chain 0 ctrl 8, the pluck at gain 0: s7's frame)
#   ripwp / ripgp    the same with PLOV=0 (the pluck overlay's layer hidden in both builds)
#   plk / plkg       a visible pluck (gain 1) held 150 ms in and pinned to t 0.15 s, under the wave / glint ripple: the
#                    mid-pluck frame; plkn the same pluck with no ripple (its overlay on Pixi's canvas in both builds)
#   riph / riphu     the wave ripple on the thread point nearest the head glow, at t 0.2 s (its front then crosses the
#                    glow's ring beyond the start marker); riphu with UNDER=0
#   base / fog / under   the four mazes at rest, the fog link, and the same with UNDER=0
# The kit (scripts/gf_same, gl:wg at rest on A_4, D_1, L, the daily) runs first unless -NoKit. Out: s7\out\<OutName>.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s9c agent' -What 's9c sameness' -Cmd "& '<this>' -Chg <sha> [-NoKit] [-Only a,b]"
param([string]$Chg = '47153222d', [int]$Port = 5989, [string]$Run = 's9c', [switch]$NoKit, [switch]$NoSame,
  [string]$Only = '', [string]$OutName = 's9c_1')
$ErrorActionPreference = 'Stop'
$wt = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$s7 = Join-Path $PSScriptRoot '..\s7'
$out = Join-Path $s7 "out\$OutName"
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out 'run9c.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
$code = 0
if (-not $NoKit) {
  Log "kit start $Chg"
  & pwsh -NoProfile -File (Join-Path $wt 'scripts\gf_same\gf_same.ps1') -Ref $Chg -Run $Run -Tags 'gl,wg' -Pairs 'gl:wg' -Poses 'rest' 2>&1 |
    Tee-Object -FilePath (Join-Path $out 'kit.log')
  Log "kit exit $LASTEXITCODE"
}
if ($NoSame) { exit $code }
$B = Join-Path $env:TEMP 'k1805s7-b'
$prof = Join-Path $env:TEMP 'k1805s9c-prof-same9c'
$a4 = '4.FGH1HtvQeDjm6e4BII'
$batches = @(
  @{ id = 'ripw'; env = @{ RIPPLE = 'wave:0.35' }; pairs = @("ripw=$a4") },
  @{ id = 'ripg'; env = @{ RIPPLE = 'glint:0.35' }; pairs = @("ripg=$a4") },
  @{ id = 'ripwp'; env = @{ RIPPLE = 'wave:0.35'; PLOV = '0' }; pairs = @("ripwp=$a4") },
  @{ id = 'ripgp'; env = @{ RIPPLE = 'glint:0.35'; PLOV = '0' }; pairs = @("ripgp=$a4") },
  @{ id = 'plk'; env = @{ RIPPLE = 'wave:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plk=$a4") },
  @{ id = 'plkg'; env = @{ RIPPLE = 'glint:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plkg=$a4") },
  @{ id = 'plkn'; env = @{ RIPPLE = 'none:0'; PLUCK = '1:150:0.15' }; pairs = @("plkn=$a4") },
  @{ id = 'riph'; env = @{ RIPPLE = 'wave:0.2:head' }; pairs = @("riph=$a4") },
  @{ id = 'riphu'; env = @{ RIPPLE = 'wave:0.2:head'; UNDER = '0' }; pairs = @("riphu=$a4") },
  @{ id = 'base'; env = @{}; pairs = @("A_4=$a4", 'D_1=1&tlk=border', 'L=3.FCBQ1H6L4-6NPbeg8HHN09w', 'daily=daily=1') },
  @{ id = 'fog'; env = @{}; pairs = @("fogd=$a4&xp=fog") },
  @{ id = 'under'; env = @{ UNDER = '0' }; pairs = @("A_4u=$a4", 'dailyu=daily=1') }
)
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  if (-not (Test-Path "$B\$Chg\index.html")) { throw "no build $B\$Chg" }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Chg") `
    -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
  Start-Sleep -Seconds 1
  foreach ($bt in $batches) {
    if ($Only -and ($Only -split '[, ]') -notcontains $bt.id) { continue }
    foreach ($k in @('RIPPLE', 'HIDE', 'UNDER', 'PLOV', 'PLUCK')) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
    $env:PROFILE = $prof
    foreach ($k in $bt.env.Keys) { Set-Item "Env:$k" $bt.env[$k] }
    Log "same9c $($bt.id) start"
    node (Join-Path $PSScriptRoot 'same9c.mjs') "http://localhost:$Port/s" $out @($bt.pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same9c.log')
    Log "same9c $($bt.id) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
  }
} finally {
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code
