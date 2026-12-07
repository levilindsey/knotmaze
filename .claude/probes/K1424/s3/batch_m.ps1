# K1424 s2: captures of one build (run inside scripts/perf_lock.ps1 -Cmd). BIG (2400x1600) unless -Small.
#   pwsh batch_m.ps1 -Port 5945 -Build master [-Mazes A_4,A_4f] [-Modes today,gf] [-CensusBuild master] [-Profile name] [-Small]
param([int]$Port, [string]$Build, [string[]]$Mazes = @('A_4', 'A_4f'), [string[]]$Modes = @('today', 'gf'), [int]$Moves = 8, [string]$CensusBuild = '', [string]$Profile = '', [switch]$Small)
$here = $PSScriptRoot
if (-not $Small) { $env:BIG = '1' }
& (Join-Path $here run_caps.ps1) -Port $Port -Build $Build -Mazes $Mazes -Modes $Modes -Moves $Moves -CensusBuild $CensusBuild -Profile $Profile
$env:BIG = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
