# K1805 s7: serve the s7 builds ($env:TEMP\k1805s7-b\<sha>) and run quick7.mjs on them, one Chrome, its own profile
# (deleted after). Run under the perf lock (scripts/perf_lock.ps1 -Cmd "& '<this>' ...").
#   pwsh quick7.ps1 -Out <dir> -Pairs 'a4wg=4.FGH1HtvQeDjm6e4BII&snd=none&gfb=wgpu', ... [-Tag s] [-Port 5987] [-Env @{SETTLE='6000'}]
param(
  [Parameter(Mandatory)][string]$Out,
  [Parameter(Mandatory)][string[]]$Pairs,
  [string]$Chg = '64545ffbf',
  [string]$Base = 'e81bd347e',
  [string]$Tag = 's',
  [int]$Port = 5987,
  [hashtable]$Env = @{}
)
$ErrorActionPreference = 'Stop'
$B = Join-Path $env:TEMP 'k1805s7-b'
$serve = Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'
$prof = Join-Path $env:TEMP ("k1805s7-prof-quick-{0}" -f (Get-Date -Format 'HHmmss'))
New-Item -ItemType Directory -Force $Out | Out-Null
$srv = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  $srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @($serve, "$Port", $B, "s=$Chg", "m=$Base") `
    -RedirectStandardOutput (Join-Path $Out 'serve.out.txt') -RedirectStandardError (Join-Path $Out 'serve.err.txt')
  Start-Sleep -Seconds 1
  $env:PROFILE = $prof
  foreach ($k in $Env.Keys) { Set-Item "Env:$k" $Env[$k] }
  node (Join-Path $PSScriptRoot 'quick7.mjs') "http://localhost:$Port/$Tag" $Out @Pairs 2>&1 | Tee-Object -FilePath (Join-Path $Out 'quick7.log')
  $code = $LASTEXITCODE
} finally {
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit $code
