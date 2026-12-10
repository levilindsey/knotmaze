# K1762 s1: every perf-locked step in turn, each its own hold: the captures (c3: A_4 zoomed, master m vs fix f; c4: L,
# D_1, daily 1, seed 7 with scenes), then hold A (drag, npm test, npm run build), then hold B (offline FXC).
#   pwsh run_all.ps1 [-MaxWait 75]
param([int]$MaxWait = 75)
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..')).Path
$out = Join-Path $here 'out'
$lock = Join-Path $wt 'scripts\perf_lock.ps1'
$cmd = "& '$here\run_cap.ps1' -Dir c3 -Links A_4 -Builds 'm=http://localhost:5990','f=http://localhost:5992' -Zoom '351.7,313.5,4,-50'; & '$here\run_cap.ps1' -Dir c4 -Links 'L,D_1,dy,S7' -Builds 'm=http://localhost:5990','f=http://localhost:5992'"
"captures start $(Get-Date -Format HH:mm:ss)" | Out-File (Join-Path $out 'run_all.log')
& pwsh $lock -Owner 'claude K1762 s1' -What 'gf captures A_4 zoom + 4 mazes, master vs fix' -MaxWaitMin $MaxWait -Cmd $cmd *> (Join-Path $out 'lock1.log')
"captures exit $LASTEXITCODE at $(Get-Date -Format HH:mm:ss)" | Out-File -Append (Join-Path $out 'run_all.log')
& pwsh (Join-Path $here 'hold_checks.ps1') -Hold A -MaxWait $MaxWait
"hold A done at $(Get-Date -Format HH:mm:ss)" | Out-File -Append (Join-Path $out 'run_all.log')
& pwsh (Join-Path $here 'hold_checks.ps1') -Hold B -MaxWait $MaxWait
"hold B done at $(Get-Date -Format HH:mm:ss)" | Out-File -Append (Join-Path $out 'run_all.log')
