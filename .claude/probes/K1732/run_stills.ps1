# K1732 s1: the 0 px check on A_4 under rp=gf (PRELOAD=1, page chrome masked, phw=0), master against the branch
# and master again, under the perf lock. Run from the worktree:
#   pwsh -NoProfile -File .claude/probes/K1732/run_stills.ps1 -Out <dir> -Profile <warm profile> -M <master url> -B <branch url>
param([string]$Out, [string]$Profile, [string]$M, [string]$B)
$env:LINKS = "A_4"; $env:RENDERERS = "gf"; $env:PRELOAD = "1"; $env:HIDECHROME = "1"
$cmd = "node .claude/probes/K1732/stills_a4.mjs '$Out' '$Profile' m=$M b=$B m2=$M"
& pwsh -NoProfile -File scripts/perf_lock.ps1 -Owner k1732s1 -What "A_4 gf stills" -Cmd $cmd
exit $LASTEXITCODE
