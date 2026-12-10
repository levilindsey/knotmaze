# K1456 S16 lock sequence 4/5: cold first gf picture (S11's r11.ps1), six fresh profiles per build, interleaved m s s m.
param([string]$Link = 'a4')
$runs = if ($Link -eq 'a4') { 'm:a4,s:a4,s:a4,m:a4,m:a4,s:a4,s:a4,m:a4,m:a4,s:a4,s:a4,m:a4' } else { 'm:dy,s:dy,s:dy,m:dy,m:dy,s:dy,s:dy,m:dy,m:dy,s:dy,s:dy,m:dy' }
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s11\r11.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b' -Port 5962 -Tags 'm=3430eaa95,s=c3e7c9750' -Runs $runs -Out 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s16\out\cold-$Link' -Cap 150 -Stamp 'm=3430eaa,s=c3e7c97' *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s16\out\h4-$Link.log'
