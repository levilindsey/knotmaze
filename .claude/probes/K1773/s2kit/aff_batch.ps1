# K1773 s2: the app's A_4 drag on master (m) and the WASM build (w), Chrome free (any logical CPU), then held to
# one logical CPU per physical core (affinity 0x555555, inherited by node and Chrome). perf lock.
$o = Join-Path $PSScriptRoot 'out'; $t2 = Join-Path $PSScriptRoot 't2.ps1'
& $t2 -Out (Join-Path $o 'aff_free') -Map 'm=0d0366f34,w=w' -Port 5951 -Rounds 2 | Select-String 'DONE|KILLED'
(Get-Process -Id $PID).ProcessorAffinity = [IntPtr]0x555555
& $t2 -Out (Join-Path $o 'aff_even') -Map 'm=0d0366f34,w=w' -Port 5951 -Rounds 2 | Select-String 'DONE|KILLED'
exit 0
