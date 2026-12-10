# K1762 s1: one capture batch (call it under scripts/perf_lock.ps1). Every capture writes out\<Dir>.log.
#   & .\run_cap.ps1 -Dir c3 -Links A_4 -Builds 'm=http://localhost:5990','f=http://localhost:5992' [-Zoom '351.7,313.5,4,-50'] [-Rest] [-NoScene]
param(
  [Parameter(Mandatory)][string]$Dir,
  [Parameter(Mandatory)][string]$Links,
  [Parameter(Mandatory)][string[]]$Builds,
  [string]$Zoom = '',
  [switch]$Rest,
  [switch]$NoScene,
  [string]$Profile = "$env:TEMP\k1762-prof"
)
$here = $PSScriptRoot
$Builds = @($Builds | ForEach-Object { $_ -split ',' })  # K1762 s2: one comma-joined string (pwsh -File) works too
$out = Join-Path $here "out\$Dir"
New-Item -ItemType Directory $out -Force | Out-Null
$env:LINKS = $Links; $env:SCENE = if ($NoScene) { '' } else { '1' }; $env:PRELOAD = '1'
$env:ZOOM = $Zoom; $env:REST = if ($Rest) { '1' } else { '' }
$t0 = Get-Date
& node (Join-Path $here 'cap.mjs') $out $Profile @Builds *> (Join-Path $here "out\$Dir.log")
$code = $LASTEXITCODE
"run_cap $Dir exit $code in $([int]((Get-Date) - $t0).TotalSeconds) s" | Tee-Object -FilePath (Join-Path $here "out\$Dir.log") -Append
exit $code
