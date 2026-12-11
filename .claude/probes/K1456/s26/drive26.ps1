# K1456 S26: S18's drive18.ps1, renamed. Runs hold26.ps1 under scripts/perf_lock.ps1, one hold at a time, until it prints "all done" or -Until
# (HH:mm) passes. perf_lock makes this owner wait 45 s between holds, so other owners get their turns.
#   pwsh drive26.ps1 -Chg <sha> -Until <HH:mm, today> [-Base <sha>] [-Done <marker folder>] [-Skip build] [-First cold]
param([Parameter(Mandatory)][string]$Chg, [Parameter(Mandatory)][string]$Until, [string]$Base = 'aea11db62',
  [string]$Done = 'h26-done', [string]$Skip = '', [string]$First = '')
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s26'; $O = "$W\.claude\probes\K1456\s26\out"
New-Item -ItemType Directory $O -Force | Out-Null
$end = [datetime]::ParseExact($Until, 'HH:mm', $null)
for ($i = 0; $i -lt 8 -and (Get-Date) -lt $end; $i++) {
  $res = pwsh -NoProfile -File "$W\scripts\perf_lock.ps1" -Owner 'claude K1456 S26' -What "checks hold $i ($Done)" -Cmd "& '$W\.claude\probes\K1456\s26\hold26.ps1' -Chg $Chg -Base $Base -Cut $Until -Done $Done -Skip '$Skip' -First '$First'"
  "$(Get-Date -Format HH:mm:ss) hold $i`: $($res -join ' / ')" | Out-File -Append "$O\drive26.log"
  if ($res -match 'all done') { break }
}
