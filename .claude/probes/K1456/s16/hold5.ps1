# K1456 S16 lock sequence 5: bisect A_4's diff. Builds c1 alone (1f450623a) and c1+B1+B1b (fa5f1362d), then cap13 on A_4 only.
$t0 = Get-Date
$B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s16\out'
foreach ($r in '1f450623a', 'fa5f1362d') { pwsh -NoProfile -File 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\scripts\preview.ps1' -Ref $r -Root $B -BuildOnly *> "$O\h5-build-$r.log"; "build $r exit $LASTEXITCODE at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h5.log" }
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s13\cap13.ps1' -Root $B -Tags 'm=3430eaa95,c=1f450623a,b=fa5f1362d,s=c3e7c9750' -Port 5960 -Links 'A_4' -CapMin 11 -OutName s16bis *> "$O\h5-cap.log"
"cap done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h5.log"
