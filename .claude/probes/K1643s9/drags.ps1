# K1643 s9: the browser drags in one perf-lock hold: build + serve master and a ref (serve.ps1), t9a.txt (A B B A)
# and t9b.txt (master-master control) through K1643's run.ps1, the summary (drag_ab.ps1), then stop the servers.
#   pwsh scripts/perf_lock.ps1 -Owner <o> -What <w> -Cmd "pwsh .claude/probes/K1643s9/drags.ps1 -Ref <sha>"
param([string]$Master = '40d068d2d', [Parameter(Mandatory)][string]$Ref)
$here = $PSScriptRoot
$runner = Join-Path $here '..\K1643\run.ps1'
try {
  & pwsh -NoProfile -File (Join-Path $here 'serve.ps1') -Refs "$Master,$Ref" -Ports '5850,5851'
  if ($LASTEXITCODE) { throw "serve failed ($LASTEXITCODE)" }
  & pwsh -NoProfile -File $runner -Batch (Join-Path $here 't9a.txt') -Out (Join-Path $here 'out\t9a')
  & pwsh -NoProfile -File $runner -Batch (Join-Path $here 't9b.txt') -Out (Join-Path $here 'out\t9b')
  & pwsh -NoProfile -File (Join-Path $here 'drag_ab.ps1')
} finally {
  & pwsh -NoProfile -File (Join-Path $here 'serve.ps1') -Stop
}
