# K1745 a: the timing holds, each its own scripts/perf_lock.ps1 call: A_4 cold first pictures x3 per build (fresh
# profiles, alternating), a warm return and the drag on the last cold profile of each; then the daily's cold first
# pictures x3 per build. Lines in out/t_a4/lines.txt and out/t_daily/lines.txt, drags in out/t_a4/dr/. Run from the
# worktree root.
#   & .claude\probes\K1745\a\chain_d.ps1 -Root <builds> -Master <sha> -Change <sha>
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$Change,
  [switch]$NoDaily)
$here = $PSScriptRoot
$out = Join-Path $here "out"
$o = "claude K1745 a"
$tags = "m=$Master,s=$Change"
$r1 = "m:t7:a4,s:t7:a4,s:t7:a4,m:t7:a4,m:w:a4,m:dr:a4,s:t7:a4,s:w:a4,s:dr:a4,m:t7:a4"
pwsh scripts/perf_lock.ps1 -Owner $o -What "cold/warm/drag timings A_4 (run_a)" -Cmd "& '$here\run_a.ps1' -Root '$Root' -Port 5981 -Tags $tags -Runs $r1 -Out '$out\t_a4' -Cap 180" *> (Join-Path $out "t_a4.txt")
"$(Get-Date -Format HH:mm:ss) t_a4 exit $LASTEXITCODE"
if ($NoDaily) { exit 0 }
$r2 = "s:t7:daily,m:t7:daily,m:t7:daily,s:t7:daily,s:t7:daily,m:t7:daily"
pwsh scripts/perf_lock.ps1 -Owner $o -What "cold timings daily (run_a)" -Cmd "& '$here\run_a.ps1' -Root '$Root' -Port 5984 -Tags $tags -Runs $r2 -Out '$out\t_daily' -Cap 180" *> (Join-Path $out "t_daily.txt")
"$(Get-Date -Format HH:mm:ss) t_daily exit $LASTEXITCODE"
exit 0
