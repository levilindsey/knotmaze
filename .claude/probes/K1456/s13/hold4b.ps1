# K1456 S13: two more long frame captures of cold A_4 (s then m), as hold4a's, then two more loads of the change on L
# (cap13, s2 and s3, the shared profile) for the start dot's flip within a build. Each part runs only while it can end by 21:01.
$end = Get-Date '2026-12-09T21:01:00'; $left = { ($end - (Get-Date)).TotalMinutes }
if ((& $left) -ge 10) {
$env:QUIET = "5"; $env:LASTSRC = "4"
& 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\run13.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s13-b' -Port 5972 -Tags 'm=f1c14db18,s=24ad8c339' -Runs 's:fl:a4,m:fl:a4' -Out 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\fl2' -Cap 330 *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4b.log'
$env:QUIET = $null; $env:LASTSRC = $null
} else { "fl2 skipped (late)" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\hold4b.log' }
if ((& $left) -ge 7) {
  & 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\cap13.ps1' -Root 'C:\Users\lsl\AppData\Local\Temp\k1456s13-b' -Tags 's2=24ad8c339,s3=24ad8c339' -Port 5970 -Links L -CapMin 7 -Prof 'C:\Users\lsl\AppData\Local\Temp\k1456s13-prof-shared' -OutName capL2 *> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\h4-capL2.log' } else { "capL2 skipped (late)" | Out-File -Append 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13\.claude\probes\K1456\s13\out\h4-capL2.log' }
