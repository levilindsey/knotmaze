# K1456 S16 follow-up lock sequence 10: D_1's two missing captures (master again, the change) into s16LD, gf pass time on A_4 (drag10, two rounds), then cold a4 pairs while time allows (stop by $End).
param([string]$End = '23:50')
$t0 = Get-Date; $stop = [datetime]::ParseExact($End, 'HH:mm', $null)
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; $B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = "$W\.claude\probes\K1456\s16\out"
& "$W\.claude\probes\K1456\s13\cap13.ps1" -Root $B -Tags 'm2=3430eaa95,r=19b132b54' -Port 5960 -Links 'D_1' -CapMin 8 -OutName s16LD *> "$O\h10-cap.log"
"cap done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h10.log"
& "$W\.claude\probes\K1456\s10\drag10.ps1" -Root $B -Tags 'm=3430eaa95,s=19b132b54' -Out "$O\drag10" -Port 5961 -Rounds 2 -WarmCapS 150 -Prof "$env:TEMP\k1456s16-prof-drag" *> "$O\h10-drag.log"
"drag done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h10.log"
$i = 0
foreach ($pair in 'm:a4,s:a4', 's:a4,m:a4', 'm:a4,s:a4') {
  if ((Get-Date).AddMinutes(3) -gt $stop) { "cold pair $i skipped at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h10.log"; break }
  & "$W\.claude\probes\K1456\s11\r11.ps1" -Root $B -Port 5962 -Tags 'm=3430eaa95,s=19b132b54' -Runs $pair -Out "$O\cold10-a4-$i" -Cap 120 -Stamp 'm=3430eaa,s=19b132b' *> "$O\h10-cold-$i.log"
  "cold pair $i done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h10.log"; $i++
}
