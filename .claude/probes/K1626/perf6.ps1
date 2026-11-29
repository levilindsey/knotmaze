# K1626 s6: step cost on a frozen state (perf6.ts), master (out/rm/src) | this worktree, L, D_1, D_4, A_3,
# each twice. Run under the perf lock:
#   & scripts/perf_lock.ps1 -Owner "claude K1626 s6" -What "step cost A/B" -Cmd "& '.claude/probes/K1626/perf6.ps1'"
$wt = Resolve-Path "$PSScriptRoot/../../.."
Set-Location $wt
$o = Join-Path $PSScriptRoot 'out/perf6'
New-Item -ItemType Directory $o -Force | Out-Null
$k = 0
foreach ($pass in 1, 2) {
  foreach ($q in @('?3.FCBQ1H6L4-6NPbeg8HHN09w', '?1', '?4', '?3.FGH1HtvQeDjm6e4BII')) {
    $k++
    node scripts/run_node.mjs .claude/probes/K1626/perf6.ts $q --settle 80 --reps 40 *> "$o/perf6_$k.txt"
    Get-Content "$o/perf6_$k.txt" | Select-String '^JSON' | ForEach-Object { $_.Line }
  }
}
exit 0
