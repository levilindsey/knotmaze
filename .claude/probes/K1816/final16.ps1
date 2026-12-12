# K1816: the last hold in one perf-lock sequence, so the stage waits once: cold first picture (interleaved),
# 0 px at rest (A_4 and the daily, warmed profile), a short phw=0 drag on A_4 (the in-thread host runs the port),
# then npm test on a quiet machine (the run without the lock had K1652's load timeout). npm run build runs outside.
#   pwsh -File final16.ps1 -Out <dir> -Map m=m0,w=w1 [-Rounds 3] [-Port 5961] [-Phw w=w1] [-NoTest]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Map, [int]$Rounds = 3, [int]$Port = 5961,
  [string]$Phw = "w=w1", [switch]$NoTest)
$kit = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $kit "..\..\..")).Path
$lock = Join-Path $repo "scripts\perf_lock.ps1"
$prof = Join-Path $env:TEMP "k1816-prof"  # t16.ps1's kept profile, removed by this exact name after the drag
New-Item -ItemType Directory -Force $Out | Out-Null
$test = if ($NoTest) { "" } else { @"
if (((Get-Date) - `$t0).TotalMinutes -lt 19) {
  '=== npm test ' + (Get-Date -Format HH:mm:ss)
  Set-Location '$repo'
  npm.cmd test *> '$Out\npm_test_hold.txt'
  'npm test exit ' + `$LASTEXITCODE
} else { '=== npm test skipped: the hold is past 19 min' }
"@ }
$cmd = @"
`$t0 = Get-Date
'=== cold ' + (Get-Date -Format HH:mm:ss)
& '$kit\run16.ps1' -What cold -Out '$Out\cold' -Map '$Map' -Rounds $Rounds -Port $Port
'=== rest ' + (Get-Date -Format HH:mm:ss)
& '$kit\run16.ps1' -What rest -Out '$Out\rest' -Map '$Map' -Rounds $Rounds -Port $Port
'=== phw=0 drag ' + (Get-Date -Format HH:mm:ss)
if (Test-Path '$prof') { 'profile $prof exists: phw=0 drag refused' } else {
  & '$kit\t16.ps1' -Out '$Out\phw0' -Map '$Phw' -Rounds 1 -Extra '&phw=0' -Port $Port
  Start-Sleep 2
  if (Test-Path '$prof') { [IO.Directory]::Delete('$prof', `$true) }
}
$test
"@
pwsh -NoProfile -File $lock -Owner "claude K1816 agent" -What "K1816 cold + rest + phw=0 drag + npm test ($Map), ~22 min" -MaxWaitMin 600 -Cmd $cmd 2>&1
"=== done $(Get-Date -Format HH:mm:ss)"
