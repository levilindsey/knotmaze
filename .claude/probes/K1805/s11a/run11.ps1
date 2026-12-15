# K1805 s11a (run11.ps1): s11a's task 3 scenes on one build ($env:TEMP\k1805s7-b\<Chg>), shot by same11.mjs on the
# tags given (default gl = today's WebGL, the plain link; au = &gfb=auto) and diffed by diff11.mjs (s9d's diff9d:
# A = the first tag, B = the second; px beyond 2 levels, the max). Batches:
#   base     A_4, D_1, L and the daily at rest (final canvas); b2: A_4 and the daily only (run only with -Only b2)
#   fog      A_4 under the fog backdrop (xp=fog)
#   ripw / ripg      the wave / glint ripple held at t 0.35 s
#   plk / plkg / plkn  a visible pluck mid-way under the wave / glint ripple / no ripple
#   riph     the wave ripple over the head glow (t 0.2 s)
#   rev      the daily's intro reveal pinned half-way (REVPIN=0.5)
#   panel    A_4 and the daily with the panel open (PANEL=1)
#   resize   A_4 resized 1200x800 -> 900x700 after the freeze
#   tab      A_4 with its tab hidden 3 s and shown again
# One Chrome profile, $env:TEMP\k1805s11a-prof-same11, deleted by exact name at the end; the server is stopped.
# Out: s11a\out\<OutName> (untracked).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11a agent' -What 's11a scenes' -Cmd "& '<this>' -Chg <sha> [-Only a,b]"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5993, [string]$Only = '', [string]$OutName = 'scenes_1',
  [string]$Tags = 'gl,au', [int]$BudgetMin = 20)
$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot "out\$OutName"
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out 'run11.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
# s11a: a queued run is trimmed by files: out\<OutName>\SKIP skips the run, SKIP_<batch id> that batch.
if (Test-Path (Join-Path $out 'SKIP')) { Log "skipped (SKIP file)"; exit 0 }
$B = Join-Path $env:TEMP 'k1805s7-b'
$prof = Join-Path $env:TEMP 'k1805s11a-prof-same11'
$a4 = '4.FGH1HtvQeDjm6e4BII'
$batches = @(
  @{ id = 'base'; env = @{}; pairs = @("A_4=$a4", 'D_1=1&tlk=border', 'L=3.FCBQ1H6L4-6NPbeg8HHN09w', 'daily=daily=1') },
  @{ id = 'b2'; env = @{}; pairs = @("A_4=$a4", 'daily=daily=1') }, # s11a task 5: base's A_4 and daily only
  @{ id = 'fog'; env = @{}; pairs = @("fogd=$a4&xp=fog") },
  @{ id = 'ripw'; env = @{ RIPPLE = 'wave:0.35' }; pairs = @("ripw=$a4") },
  @{ id = 'ripg'; env = @{ RIPPLE = 'glint:0.35' }; pairs = @("ripg=$a4") },
  @{ id = 'plk'; env = @{ RIPPLE = 'wave:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plk=$a4") },
  @{ id = 'plkg'; env = @{ RIPPLE = 'glint:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plkg=$a4") },
  @{ id = 'plkn'; env = @{ RIPPLE = 'none:0'; PLUCK = '1:150:0.15' }; pairs = @("plkn=$a4") },
  @{ id = 'riph'; env = @{ RIPPLE = 'wave:0.2:head' }; pairs = @("riph=$a4") },
  @{ id = 'rev'; env = @{ REVPIN = '0.5' }; pairs = @('rev=daily=1') },
  @{ id = 'panel'; env = @{ PANEL = '1' }; pairs = @("panA_4=$a4", 'pandaily=daily=1') },
  @{ id = 'resize'; env = @{ RESIZE = '900x700' }; pairs = @("rszA_4=$a4") },
  @{ id = 'tab'; env = @{ TABHIDE = '3000' }; pairs = @("tabA_4=$a4") }
)
$envKeys = @('RIPPLE', 'HIDE', 'UNDER', 'PLOV', 'PLUCK', 'REVPIN', 'PANEL', 'RESIZE', 'TABHIDE')
$code = 0
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  if (-not (Test-Path "$B\$Chg\index.html")) { throw "no build $B\$Chg" }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Chg") `
    -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
  Start-Sleep -Seconds 1
  $names = @()
  $t0 = Get-Date
  foreach ($bt in $batches) {
    if ($Only -and ($Only -split '[, ]') -notcontains $bt.id) { continue }
    if (Test-Path (Join-Path $out "SKIP_$($bt.id)")) { Log "skipped $($bt.id) (SKIP file)"; continue }
    if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget $BudgetMin min reached: skipped $($bt.id)"; continue }
    foreach ($k in $envKeys) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
    $env:PROFILE = $prof
    $env:TAGS = $Tags
    foreach ($k in $bt.env.Keys) { Set-Item "Env:$k" $bt.env[$k] }
    Log "same11 $($bt.id) start"
    node (Join-Path $PSScriptRoot 'same11.mjs') "http://localhost:$Port/s" $out @($bt.pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same11.log')
    Log "same11 $($bt.id) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
    $names += @($bt.pairs | ForEach-Object { ($_ -split '=', 2)[0] })
  }
  $tl = @($Tags -split ',')
  for ($i = 1; $i -lt $tl.Count; $i++) {
    $env:A = $tl[0]; $env:B = $tl[$i]
    Log "diff11 A=$($env:A) B=$($env:B) $($names -join ' ')"
    node (Join-Path $PSScriptRoot 'diff11.mjs') $out @names 2>&1 | Tee-Object -Append -FilePath (Join-Path $out "diff11_$($env:A)_$($env:B).log")
  }
} finally {
  foreach ($k in $envKeys + @('TAGS', 'PROFILE', 'A', 'B')) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code
