# K1643 s11 (copy of s9's): the browser drags in one perf-lock hold: build + serve master and a ref (serve.ps1), t11a.txt (A B B A)
# and t11b.txt (master-master control) through K1643's run.ps1, the summary (drag_ab.ps1), then stop the servers.
#   pwsh scripts/perf_lock.ps1 -Owner <o> -What <w> -Cmd "pwsh .claude/probes/K1643s11/drags.ps1 -Ref <sha> [-Shots] [-NoDrags]"
param([string]$Master = '7cecb8435', [Parameter(Mandatory)][string]$Ref, [switch]$NoDrags, [switch]$Shots)
$here = $PSScriptRoot
$runner = Join-Path $here '..\K1643\run.ps1'
try {
  & pwsh -NoProfile -File (Join-Path $here 'serve.ps1') -Refs "$Master,$Ref" -Ports '5850,5851'
  if ($LASTEXITCODE) { throw "serve failed ($LASTEXITCODE)" }
  if (-not $NoDrags) {
    & pwsh -NoProfile -File $runner -Batch (Join-Path $here 't11a.txt') -Out (Join-Path $here 'out\t11a')
    & pwsh -NoProfile -File $runner -Batch (Join-Path $here 't11b.txt') -Out (Join-Path $here 'out\t11b')
    & pwsh -NoProfile -File (Join-Path $here 'drag_ab.ps1')
  }
  if ($Shots) { & pwsh -NoProfile -File (Join-Path $here 'shots.ps1') }
} finally {
  & pwsh -NoProfile -File (Join-Path $here 'serve.ps1') -Stop
}
