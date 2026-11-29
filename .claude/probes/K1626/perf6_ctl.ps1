# K1626 s6: perf6.ts's controls. A/A (master against a second copy of master, out/rm2/src) and B/B (this
# worktree's src against a copy, out/rs6/src), L and D_1, twice each, so the A/B ratio has a measured bias.
# Run under the perf lock:
#   & scripts/perf_lock.ps1 -Owner "claude K1626 s6 perf" -What "step cost controls" -Cmd "& '.claude/probes/K1626/perf6_ctl.ps1'"
$wt = Resolve-Path "$PSScriptRoot/../../.."
Set-Location $wt
$o = Join-Path $PSScriptRoot 'out/perf6'
New-Item -ItemType Directory $o -Force | Out-Null
$rm = Join-Path $PSScriptRoot 'out/rm/src'
$rm2 = Join-Path $PSScriptRoot 'out/rm2/src'
$rs6 = Join-Path $PSScriptRoot 'out/rs6/src'
$k = 0
foreach ($pair in @(@($rm, $rm2, 'AA'), @(((Join-Path $wt 'src')), $rs6, 'BB'))) {
  foreach ($q in @('?3.FCBQ1H6L4-6NPbeg8HHN09w', '?1', '?3.FCBQ1H6L4-6NPbeg8HHN09w', '?1')) {
    $k++
    $env:AROOT = $pair[0]; $env:BROOT = $pair[1]
    node scripts/run_node.mjs .claude/probes/K1626/perf6.ts $q --settle 80 --reps 40 *> "$o/ctl_$k.txt"
    Get-Content "$o/ctl_$k.txt" | Select-String '^JSON' | ForEach-Object { "$($pair[2]) $($_.Line)" }
  }
}
Remove-Item Env:AROOT, Env:BROOT -ErrorAction SilentlyContinue
exit 0
