# diag1206 E, cause 2 (the crest phase jumps on a move): the fork3 stand one move earlier (moves=2), today's
# renderer, pinned clocks, to set against out/fork3_today (moves=3) at the same paint clock. Then cause 5 (the
# crossing dips): the fork3 and x4 stands again in debug view 5 (G = the pulse band's strength v), 2 phases.
# Under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 pulses" -What "phase pre-move cap (5920)" -Cmd "& '.claude/probes/diag1206/pulses/run_phase.ps1'"
# then: python phase.py out/fork3pre_today out/fork3_today; python dbgband.py
$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..\..\..\..')
$o = '.claude/probes/diag1206/pulses/out'
$q = 'k111&am=instant&fw=0&snd=none&pr=8'
$env:PD_PROFILE = Join-Path $env:TEMP 'diagpulses-prof-today'
$t = Get-Date
node .claude/probes/diag1206/pulses/strips.mjs "$o/fork3pre_today" today $q 2 16 *> (Join-Path $env:TEMP 'diagpulses_fork3pre_today.txt')
"fork3pre_today: $([int]((Get-Date) - $t).TotalSeconds) s, exit $LASTEXITCODE"
$env:PD_DEBUG = '5'
foreach ($s in @(@('fork3dbg_today', '3'), @('x4dbg_today', 'to:node_378'))) {
  $t = Get-Date
  node .claude/probes/diag1206/pulses/strips.mjs "$o/$($s[0])" today $q $s[1] 2 *> (Join-Path $env:TEMP "diagpulses_$($s[0]).txt")
  "$($s[0]): $([int]((Get-Date) - $t).TotalSeconds) s, exit $LASTEXITCODE"
}
$env:PD_DEBUG = $null
exit 0
