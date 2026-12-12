# K1773 s2: profiles: the app worker's drag (m: master, p: gf paused) and the bench worker alone (M). perf lock.
$k = Split-Path $PSScriptRoot -Parent
& (Join-Path $PSScriptRoot 't2.ps1') -Out (Join-Path $PSScriptRoot 'out\appprof') -Map 'm=0d0366f34,p=0d0366f34' -TagDrag 'p=pause' -Port 5951 -Rounds 1 -Prof | Select-String 'DONE'
node (Join-Path $PSScriptRoot 'wb.mjs') (Join-Path $env:TEMP 'k1773s2-wasm') 5731 A 1 (Join-Path $PSScriptRoot 'out\wbprof_A.txt') v=M prof | Select-String 'SUMMARY|profile'
exit 0
