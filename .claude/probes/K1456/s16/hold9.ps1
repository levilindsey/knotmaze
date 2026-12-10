# K1456 S16 follow-up lock sequence 9: cold first gf picture (S11's r11.ps1), three fresh profiles per build, interleaved m s s m m s; param -Link a4|dy.
param([string]$Link = 'dy')
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; $B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = "$W\.claude\probes\K1456\s16\out"
foreach ($L in ($Link -split ',')) {
  & "$W\.claude\probes\K1456\s11\r11.ps1" -Root $B -Port 5962 -Tags 'm=3430eaa95,s=19b132b54' -Runs "m:$L,s:$L,s:$L,m:$L,m:$L,s:$L" -Out "$O\cold8-$L" -Cap 150 -Stamp 'm=3430eaa,s=19b132b' *> "$O\h9-cold-$L.log"
  "cold $L done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h9.log"
}
