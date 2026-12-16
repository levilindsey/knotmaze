# K1805 s11b (run11b.ps1): s11a's run11.ps1 (same11.mjs + diff11.mjs from ..\s11a) with s11b's batches: the scenes
# s11a reached only on A_4, on D_1, L and the daily. Tags: gl (the plain link, no key: today's WebGL) and au
# (&gfb=auto: WebGPU on this profile, which holds no record). diff11: A = gl, B = au; px beyond 2 levels, the max.
#   fog3     D_1, L and the daily under the fog backdrop (xp=fog)
#   ripw3 / ripg3   the wave / glint ripple held at t 0.35 s (chain 0, ctrl 8)
#   plk3     a visible pluck mid-way under the wave ripple
#   plkg / plkn / rev / panel / resize   s11a's batches (A_4; rev and panel's second pair: the daily)
# One Chrome profile, $env:TEMP\k1805s11b-prof-same11b, deleted by exact name at the end; the server is stopped.
# Out: s11b\out\<OutName> (untracked); out\<OutName>\SKIP / SKIP_<batch> skip as in run11.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11b agent' -What 's11b scenes' -Cmd "& '<this>' -Chg <sha> [-Only a,b]"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5995, [string]$Only = '', [string]$OutName = 'scenes_1',
  [string]$Tags = 'gl,au', [int]$BudgetMin = 22)
$ErrorActionPreference = 'Stop'
$K11 = Join-Path $PSScriptRoot '..\s11a'
$out = Join-Path $PSScriptRoot "out\$OutName"
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path $out 'run11b.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (Test-Path (Join-Path $out 'SKIP')) { Log "skipped (SKIP file)"; exit 0 }
$B = Join-Path $env:TEMP 'k1805s7-b'
$prof = Join-Path $env:TEMP 'k1805s11b-prof-same11b'
$a4 = '4.FGH1HtvQeDjm6e4BII'
$d1 = '1&tlk=border'
$lL = '3.FCBQ1H6L4-6NPbeg8HHN09w'
$dy = 'daily=1'
$batches = @(
  @{ id = 'fog3'; env = @{}; pairs = @("fogD_1=$d1&xp=fog", "fogL=$lL&xp=fog", "fogdy=$dy&xp=fog") },
  @{ id = 'ripw3'; env = @{ RIPPLE = 'wave:0.35' }; pairs = @("ripwD_1=$d1", "ripwL=$lL", "ripwdy=$dy") },
  @{ id = 'ripg3'; env = @{ RIPPLE = 'glint:0.35' }; pairs = @("ripgD_1=$d1", "ripgL=$lL", "ripgdy=$dy") },
  @{ id = 'plk3'; env = @{ RIPPLE = 'wave:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plkD_1=$d1", "plkL=$lL", "plkdy=$dy") },
  @{ id = 'plkg'; env = @{ RIPPLE = 'glint:0.35'; PLUCK = '1:150:0.15' }; pairs = @("plkg=$a4") },
  @{ id = 'plkn'; env = @{ RIPPLE = 'none:0'; PLUCK = '1:150:0.15' }; pairs = @("plkn=$a4") },
  @{ id = 'rev'; env = @{ REVPIN = '0.5' }; pairs = @("rev=$dy") },
  @{ id = 'panel'; env = @{ PANEL = '1' }; pairs = @("panA_4=$a4", "pandaily=$dy") },
  @{ id = 'resize'; env = @{ RESIZE = '900x700' }; pairs = @("rszA_4=$a4") }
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
    foreach ($ek in $envKeys) { Remove-Item "Env:$ek" -ErrorAction SilentlyContinue }
    $env:PROFILE = $prof
    $env:TAGS = $Tags
    foreach ($ek in $bt.env.Keys) { Set-Item "Env:$ek" $bt.env[$ek] }
    Log "same11 $($bt.id) start"
    node (Join-Path $K11 'same11.mjs') "http://localhost:$Port/s" $out @($bt.pairs) 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same11.log')
    Log "same11 $($bt.id) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
    $names += @($bt.pairs | ForEach-Object { ($_ -split '=', 2)[0] })
  }
  $tl = @($Tags -split ',')
  for ($i = 1; $i -lt $tl.Count; $i++) {
    $env:A = $tl[0]; $env:B = $tl[$i]
    Log "diff11 A=$($env:A) B=$($env:B) $($names -join ' ')"
    node (Join-Path $K11 'diff11.mjs') $out @names 2>&1 | Tee-Object -Append -FilePath (Join-Path $out "diff11_$($env:A)_$($env:B).log")
  }
} finally {
  foreach ($ek in $envKeys + @('TAGS', 'PROFILE', 'A', 'B')) { Remove-Item "Env:$ek" -ErrorAction SilentlyContinue }
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code
