# K1713 s1 follow-up: the bar, in one perf-lock turn: ab2 (A_4 border, master 5961 / fix 5962 alternating), the
# mid-settle shots (mid.mjs, fix at 6 s and 10 s, master at 6 s), then the census capture k2 of the fix (5962) pinned to m0.
$d = $PSScriptRoot
Set-Location $d
"ab2 $(Get-Date -Format HH:mm:ss)"
& "$d\ab2.ps1"
"mid $(Get-Date -Format HH:mm:ss)"
$env:WAITMS = '6000'; node mid.mjs 5962 fix6
$env:WAITMS = '10000'; node mid.mjs 5962 fix10
$env:WAITMS = '6000'; node mid.mjs 5961 mas6
"cap $(Get-Date -Format HH:mm:ss)"
& "$d\cap.ps1" -Port 5962 -Tag k2 -Mazes 'A_4,A_5,A_3,A_6,A_7,D_1,D_2,L' -HashFrom m0 -PinFrom m0
"done $(Get-Date -Format HH:mm:ss)"
