# K1456 S16 lock sequence 6: the change without c1 (19b132b54): build, cap13 on A_4 against master, then npm test.
$t0 = Get-Date
$B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s16\out'
pwsh -NoProfile -File 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\scripts\preview.ps1' -Ref 19b132b54 -Root $B -BuildOnly *> "$O\h6-build.log"; "build exit $LASTEXITCODE at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h6.log"
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16\.claude\probes\K1456\s13\cap13.ps1' -Root $B -Tags 'm=3430eaa95,r=19b132b54' -Port 5960 -Links 'A_4' -CapMin 8 -OutName s16r *> "$O\h6-cap.log"
"cap done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h6.log"
Push-Location 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; npm test *> "$O\h6-test.log"; "npm test exit $LASTEXITCODE at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h6.log"; Pop-Location
