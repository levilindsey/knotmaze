# K1456 S17: runs hold17.ps1 under scripts/perf_lock.ps1, one hold at a time, until it prints "all done" or -Until
# (HH:mm) passes. perf_lock makes this owner wait 45 s between holds, so other owners get their turns.
#   pwsh drive17.ps1 -Chg <sha> -Until <HH:mm, today> [-Base <sha>] [-Done <marker folder>] [-ColdRuns m:a4,s:a4] [-Skip off,capA4]
param([Parameter(Mandatory)][string]$Chg, [Parameter(Mandatory)][string]$Until, [string]$Base = '25d18a37a',
  [string]$Done = 'h17-done', [string]$ColdRuns = 'm:a4,s:a4,s:a4,m:a4,m:a4,s:a4', [string]$Skip = '')
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s17'; $O = "$W\.claude\probes\K1456\s17\out"
$end = [datetime]::ParseExact($Until, 'HH:mm', $null)
for ($i = 0; $i -lt 8 -and (Get-Date) -lt $end; $i++) {
  $res = pwsh -NoProfile -File "$W\scripts\perf_lock.ps1" -Owner 'claude K1456 S17' -What "checks hold $i ($Done)" -Cmd "& '$W\.claude\probes\K1456\s17\hold17.ps1' -Chg $Chg -Base $Base -Cut $Until -Done $Done -ColdRuns '$ColdRuns' -Skip '$Skip'" -MaxWaitMin 30
  "$(Get-Date -Format HH:mm:ss) hold $i`: $($res -join ' / ')" | Out-File -Append "$O\drive17.log"
  if ($res -match 'all done') { break }
}
