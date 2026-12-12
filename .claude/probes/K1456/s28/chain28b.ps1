# K1456 S28: the second measurement chain, under one hold of the perf lock.
#  1. step1_28.ps1 -Tag s1c: one traced cold load of A_4 (what the browser does at +4.6 s) and one with a 6 s wait
#     between the launch and the navigation (PRE), both with the CPU and clock samplers.
#  2. cr28.ps1 -Tag pre: whole cold loads (S27's protocol, no samplers) of master with and without the 6 s PRE wait,
#     interleaved, on A_4, the daily and L.
#   pwsh chain28b.ps1 [-Rounds 5] [-Pre 6000]
param([int]$Rounds = 5, [int]$Pre = 6000, [switch]$Skip1)
$S = $PSScriptRoot; $root = (Resolve-Path "$S\..\..\..\..").Path
$lock = "$root\scripts\perf_lock.ps1"
$c1 = if ($Skip1) { '' } else { "& '$S\step1_28.ps1' -Tag s1c -Runs 'real:a4:::1;real:a4::$Pre' -Rounds 1; " }
$c = $c1 + "& '$S\cr28.ps1' -Builds 'm=be2c4e032' -Kinds 'm,p' -Extra 'p=m|||$Pre' -Links 'a4,dy,l' -Rounds $Rounds -Tag pre -Port 5987"
pwsh -NoProfile -File $lock -Owner 'claude K1456 S28' -What 'PRE wait A/B (cold loads)' -Cmd $c -MaxWaitMin 40
exit 0
