# K1456 S13: the warm return on an all-cached profile (r13, ten loads each), gf pass time at rest and mid-drag on A_4
# (S10's drag10.ps1, three rounds, the shared warm profile), then two long frame captures of cold A_4 (fc13.mjs, fresh
# profiles, m then s) ending 5 s after the swap that follows source 4's link (fc13's LASTSRC), cap 330 s. Each part runs
# only while it can end by 21:01 (the stage's 2 h cap is 21:09).
$t0 = Get-Date
$end = Get-Date '2026-12-09T21:01:00'; $left = { ($end - (Get-Date)).TotalMinutes }
# the warm return on a profile holding every program (S12's change-profile state: the worker links all by ~1.7 s and gf's queue unblocks before the show)
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\r13.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s13-b' -Tags 'm=f1c14db18,s=24ad8c339' -Out 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\wr3' -N 10 -Port 5973 -Shared 'C:\Users\lsl\AppData\Local\Temp\k1456s13-prof-all' -Cap 60 *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\h4-wr3.log'
"wr3 done at $([int]((Get-Date) - $t0).TotalMinutes) min" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\h4-wr3.log'
if ((& $left) -ge 5) {
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\..\s10\drag10.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s13-b' -Tags 'm=f1c14db18,s=24ad8c339' -Out 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\drag' -Port 5973 -Rounds 3 -NoWarm -Prof 'C:\Users\lsl\AppData\Local\Temp\k1456s13-prof-shared' *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a-drag.log'
"drag done at $([int]((Get-Date) - $t0).TotalMinutes) min" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a-drag.log'
} else { "drag skipped (late)" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a-drag.log' }
if ((& $left) -ge 10) {
$env:QUIET = "5"; $env:LASTSRC = "4"
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\run13.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s13-b' -Port 5971 -Tags 'm=f1c14db18,s=24ad8c339' -Runs 'm:fl:a4,s:fl:a4' -Out 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\fl1' -Cap 330 *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a.log'
$env:QUIET = $null; $env:LASTSRC = $null
"fl1 done at $([int]((Get-Date) - $t0).TotalMinutes) min" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a.log'
} else { "fl1 skipped (late)" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4a.log' }
