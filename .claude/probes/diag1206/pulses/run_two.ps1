# diag1206 E (K1201): the two-ended ridge stand (k111, moves 0,236,237,61: edge 20's ridge 0.21 world from
# mnode_52, found by twoscan.mjs), today and rp=gf, pinned clocks. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 pulses" -What "two-ended ridge caps (5920)" -Cmd "& '.claude/probes/diag1206/pulses/run_two.ps1'"
# then: $env:TWO='mnode_52:20'; python kymo.py out/two_today out/two_gf out/sheets_two two
$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..\..\..\..')
$o = '.claude/probes/diag1206/pulses/out'
$q = 'k111&am=instant&fw=0&snd=none&pr=8'
foreach ($rp in 'today', 'gf') {
  $env:PD_PROFILE = Join-Path $env:TEMP "diagpulses-prof-$rp"
  $t = Get-Date
  node .claude/probes/diag1206/pulses/strips.mjs "$o/two_$rp" $rp $q 'seq:0,236,237,61' 16 *> (Join-Path $env:TEMP "diagpulses_two_$rp.txt")
  "two_${rp}: $([int]((Get-Date) - $t).TotalSeconds) s, exit $LASTEXITCODE"
}
exit 0
