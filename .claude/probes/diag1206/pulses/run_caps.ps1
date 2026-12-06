# diag1206 E: the four pinned-clock captures (stands fork3, x4; today and rp=gf), meant to run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 pulses" -What "pulse strips 4 caps (5920)" -Cmd "& '.claude/probes/diag1206/pulses/run_caps.ps1'"
# Outputs in .claude/probes/diag1206/pulses/out/<stand>_<rp>/ (untracked). The gf profile must be warm (one gf load before).
$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..\..\..\..')
$o = '.claude/probes/diag1206/pulses/out'
$q = 'k111&am=instant&fw=0&snd=none&pr=8'
$runs = @(
  @{ name = 'fork3_today'; rp = 'today'; moves = '3' },
  @{ name = 'fork3_gf'; rp = 'gf'; moves = '3' },
  @{ name = 'x4_today'; rp = 'today'; moves = 'to:node_378' },
  @{ name = 'x4_gf'; rp = 'gf'; moves = 'to:node_378' }
)
foreach ($r in $runs) {
  $env:PD_PROFILE = Join-Path $env:TEMP "diagpulses-prof-$($r.rp)"
  $t = Get-Date
  node .claude/probes/diag1206/pulses/strips.mjs "$o/$($r.name)" $r.rp $q $r.moves 16 *> (Join-Path $env:TEMP "diagpulses_$($r.name).txt")
  "$($r.name): $([int]((Get-Date) - $t).TotalSeconds) s, exit $LASTEXITCODE"
}
exit 0
