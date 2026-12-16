# K1805 s11b (nokey11b.ps1): the no-key picture, before against after. s11a's same11.mjs shoots the plain link (tag gl:
# no key, today's WebGL) of A_4, D_1, L and the daily on build Old (as s/), then on build New (as n/), each into its
# own folder; New's shots are copied beside Old's as tag gk and diff11.mjs (A=gl B=gk) counts the pixels that differ
# (its gk tag does not demand WebGPU). One Chrome profile, $env:TEMP\k1805s11b-prof-nokey, deleted by exact name at
# the end; the server is stopped. Out: s11b\out\<OutName> (untracked).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11b agent' -What 's11b no-key' -Cmd "& '<this>' -Old <sha> -New <sha>"
param([Parameter(Mandatory)][string]$Old, [Parameter(Mandatory)][string]$New, [int]$Port = 5996, [string]$OutName = 'nokey')
$ErrorActionPreference = 'Stop'
$K11 = Join-Path $PSScriptRoot '..\s11a'
$out = Join-Path $PSScriptRoot "out\$OutName"
$dirS = Join-Path $out 's'; $dirN = Join-Path $out 'n'
New-Item -ItemType Directory -Force $dirS, $dirN | Out-Null
$log = Join-Path $out 'nokey11b.log'
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
$B = Join-Path $env:TEMP 'k1805s7-b'
$prof = Join-Path $env:TEMP 'k1805s11b-prof-nokey'
$pairs = @('A_4=4.FGH1HtvQeDjm6e4BII', 'D_1=1&tlk=border', 'L=3.FCBQ1H6L4-6NPbeg8HHN09w', 'daily=daily=1')
$names = @($pairs | ForEach-Object { ($_ -split '=', 2)[0] })
$code = 0
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  foreach ($c in @($Old, $New)) { if (-not (Test-Path "$B\$c\index.html")) { throw "no build $B\$c" } }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), "$Port", $B, "s=$Old", "n=$New") `
    -RedirectStandardOutput (Join-Path $out 'serve.out.txt') -RedirectStandardError (Join-Path $out 'serve.err.txt')
  Start-Sleep -Seconds 1
  $env:PROFILE = $prof
  $env:TAGS = 'gl'
  foreach ($run in @(@{ m = 's'; d = $dirS }, @{ m = 'n'; d = $dirN })) {
    Log "same11 $($run.m) start"
    node (Join-Path $K11 'same11.mjs') "http://localhost:$Port/$($run.m)" $run.d @pairs 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'same11.log')
    Log "same11 $($run.m) exit $LASTEXITCODE"
    if ($LASTEXITCODE -ne 0) { $code = 1 }
  }
  foreach ($nm in $names) {
    foreach ($ext in @('png', 'json')) {
      Copy-Item -LiteralPath (Join-Path $dirS "$($nm)_gl.$ext") -Destination (Join-Path $out "$($nm)_gl.$ext") -Force
      Copy-Item -LiteralPath (Join-Path $dirN "$($nm)_gl.$ext") -Destination (Join-Path $out "$($nm)_gk.$ext") -Force
    }
  }
  $env:A = 'gl'; $env:B = 'gk'
  Log "diff11 A=gl(old) B=gk(new) $($names -join ' ')"
  node (Join-Path $K11 'diff11.mjs') $out @names 2>&1 | Tee-Object -Append -FilePath (Join-Path $out 'diff11_old_new.log')
} finally {
  foreach ($ek in @('TAGS', 'PROFILE', 'A', 'B')) { Remove-Item "Env:$ek" -ErrorAction SilentlyContinue }
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
Log "done $code"
exit $code
