# K1456 S16 follow-up lock sequence 7: build master and 19b132b54, 0 px at rest on L and D_1 (cap13: master, master again, the change), then npm run build on 19b132b54.
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; $B = 'C:\Users\lsl\AppData\Local\Temp\k1456s16-b'; $O = "$W\.claude\probes\K1456\s16\out"
foreach ($ref in '3430eaa95', '19b132b54') { pwsh -NoProfile -File "$W\scripts\preview.ps1" -Ref $ref -Root $B -BuildOnly *> "$O\h7-build-$ref.log"; "build $ref exit $LASTEXITCODE at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h7.log" }
& "$W\.claude\probes\K1456\s13\cap13.ps1" -Root $B -Tags 'm=3430eaa95,m2=3430eaa95,r=19b132b54' -Port 5960 -Links 'L,D_1' -CapMin 14 -OutName s16LD *> "$O\h7-cap.log"
"cap done at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h7.log"
Push-Location $W; npm run build *> "$O\h7-npmbuild.log"; "npm run build exit $LASTEXITCODE at $([int]((Get-Date) - $t0).TotalSeconds) s" | Out-File -Append "$O\h7.log"; Pop-Location
