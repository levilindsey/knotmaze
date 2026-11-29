# K1626 s5: step cost, master (out/rm/src) against this worktree: bench.ts (5 rounds, the settle's first 60
# frames, L, D_1, D_4) and perf5.ts (one process, alternating, 40 frames, plus the hook law's own share).
# Run under the perf lock:
#   & scripts/perf_lock.ps1 -Owner "claude K1626 s5" -What "step cost A/B" -Cmd "& '.claude/probes/K1626/perf5.ps1'"
$wt = Resolve-Path "$PSScriptRoot/../../.."
Set-Location $wt
$o = Join-Path $PSScriptRoot 'out/perf5'
New-Item -ItemType Directory $o -Force | Out-Null
node scripts/run_node.mjs .claude/probes/K1626/bench.ts .claude/probes/K1626/out/rm . 5 60 *> "$o/bench.txt"
Get-Content "$o/bench.txt" | Select-String '^SUMMARY' | ForEach-Object { $_.Line }
$k = 0
foreach ($q in @('?3.FCBQ1H6L4-6NPbeg8HHN09w', '?1', '?4', '?3.FCBQ1H6L4-6NPbeg8HHN09w')) {
  $k++
  node scripts/run_node.mjs .claude/probes/K1626/perf5.ts $q --frames 40 *> "$o/perf5_$k.txt"
  Get-Content "$o/perf5_$k.txt" | Select-String '^JSON' | ForEach-Object { $_.Line }
}
exit 0
