# K1805 s9b (run9b.ps1): s9a's run9.ps1 with the ripple batches split by layer: 'ripwp'/'ripgp' (PLOV=0: the pluck
# overlay's layer hidden in both builds) and 'ripwu' (UNDER=0). same7.mjs is s7's, the out dir s7\out\<OutName>.
# K1805 s9a (run9.ps1): s7's run7.ps1 with the four mazes at rest with the under-weave layer drawn (batch 'base') and the
# fog link (batch 'fog'), for s9a's table. The rest as run7:
# K1805 s7 (run7.ps1): the stage's picture checks in one perf-lock hold. (1) The sameness kit (scripts/gf_same: gl:wg
# at rest on A_4, D_1, L and the daily, plus its pipeline listing) on the change. (2) same7.mjs on the TEMP build
# ($env:TEMP\k1805s7-b\<Chg>): every background effect at bgs=0 and one "-x" program (bgsz 1.5) on A_4, the fog
# backdrop (xp=fog), the ripple (wave and glint, held at t 0.35 s), and the chrome over the knot (HIDE=0) on A_4 and
# the daily. One Chrome profile for (2) (k1805s7-prof-same7, deleted by exact name after). Diff with diff7.mjs.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s7 agent' -What 's7 sameness' -Cmd "& '<this>' [-NoKit] [-NoSame]"
param([string]$Chg = '64545ffbf', [int]$Port = 5989, [string]$Run = 's7same', [switch]$NoKit, [switch]$NoSame,
  [string]$Only = '', [string]$OutName = 's9a_final')
# s7b: -OutName picks out\<name> (s7b's shots: same7b); batches 'base' (the four scenes at rest, same7) and 'under'
# (the same with UNDER=0: the under-weave layer hidden in both builds)
$ErrorActionPreference = 'Stop'
$wt = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$s7 = Join-Path $PSScriptRoot '..\s7'
$out = Join-Path $s7 "out\$OutName"
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out 'run7.log'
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
$prof = Join-Path $env:TEMP 'k1805s9b-prof-same9b'
$a4 = '4.FGH1HtvQeDjm6e4BII'
$batches = @(
  @{ id = 'fx'; env = @{}; pairs = @("vellum=$a4&bg=vellum&bgs=0", "mist=$a4&bg=mist&bgs=0", "wash=$a4&bg=wash&bgs=0",
      "silk=$a4&bg=silk&bgs=0", "aurora=$a4&bg=aurora&bgs=0", "contours=$a4&bg=contours&bgs=0", "paperx=$a4&bg=paper&bgs=0&bgsz=1.5",
      "fog=$a4&xp=fog") },
  @{ id = 'ripw'; env = @{ RIPPLE = 'wave:0.35' }; pairs = @("ripw=$a4") },
  @{ id = 'ripg'; env = @{ RIPPLE = 'glint:0.35' }; pairs = @("ripg=$a4") },
  @{ id = 'ripwp'; env = @{ RIPPLE = 'wave:0.35'; PLOV = '0' }; pairs = @("ripwp=$a4") },
  @{ id = 'ripgp'; env = @{ RIPPLE = 'glint:0.35'; PLOV = '0' }; pairs = @("ripgp=$a4") },
  @{ id = 'ripwu'; env = @{ RIPPLE = 'wave:0.35'; UNDER = '0' }; pairs = @("ripwu=$a4") },
  @{ id = 'hud'; env = @{ HIDE = '0' }; pairs = @("a4hud=$a4", 'dailyhud=daily=1') },
  @{ id = 'base'; env = @{}; pairs = @("A_4=$a4", 'D_1=1&tlk=border', 'L=3.FCBQ1H6L4-6NPbeg8HHN09w', 'daily=daily=1') },
  @{ id = 'fog'; env = @{}; pairs = @("fogd=$a4&xp=fog") },
  @{ id = 'under'; env = @{ UNDER = '0' }; pairs = @("A_4u=$a4", 'D_1u=1&tlk=border', 'Lu=3.FCBQ1H6L4-6NPbeg8HHN09w', 'dailyu=daily=1',
      "fogu=$a4&xp=fog") }
)
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  if (-not (Test-Path "$B\$Chg\index.html")) { throw "no build $B\$Chg" }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Chg") `
    -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
  Start-Sleep -Seconds 1
  foreach ($bt in $batches) {
    if ($Only -and ($Only -split ',') -notcontains $bt.id) { continue }
    foreach ($k in @('RIPPLE', 'HIDE', 'UNDER', 'PLOV')) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
    $env:PROFILE = $prof
    foreach ($k in $bt.env.Keys) { Set-Item "Env:$k" $bt.env[$k] }
    Log "same7 $($bt.id) start"
    node (Join-Path $s7 'same7.mjs') "http://localhost:$Port/s" $out @($bt.pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same7.log')
    Log "same7 $($bt.id) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
  }
} finally {
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code


