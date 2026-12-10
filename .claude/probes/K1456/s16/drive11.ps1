# K1456 S16 follow-up driver: re-queues hold11.ps1 under the perf lock (one hold of at most 19 min each) until all steps are done or -EndAt passes.
param([Parameter(Mandatory)][string]$EndAt)
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s16'; $L = "$W\.claude\probes\K1456\s16\out\h11.log"
Set-Location $W
while ((Get-Date) -lt [datetime]$EndAt) {
  pwsh -NoProfile -File scripts/perf_lock.ps1 -Owner "claude K1456 S16" -What "S16 follow-up: drag, D_1, cold (hold11)" -MaxWaitMin 85 -Cmd "& '$W\.claude\probes\K1456\s16\hold11.ps1' -EndAt '$EndAt'"
  "lock run exit $LASTEXITCODE at $(Get-Date -Format HH:mm:ss)"
  if ((Test-Path $L) -and (Select-String -Path $L -Pattern 'all done' -Quiet)) { break }
  if ((Test-Path $L) -and ((Get-Content $L -Tail 1) -match 'deferred') -and (Get-Date).AddMinutes(4) -gt [datetime]$EndAt) { break }
}
"driver exit at $(Get-Date -Format HH:mm:ss)"
