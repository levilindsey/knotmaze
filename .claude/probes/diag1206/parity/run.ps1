# diag1206 lane A: run par.mjs rows under the perf lock. Usage:
#   pwsh .claude/probes/diag1206/parity/run.ps1 -Tag s1 -Rows "fill,border" [-Port 5890]
# Output: .claude/probes/diag1206/parity/out/<Tag>/ (shots, rows.jsonl, run.log). Profile: $env:TEMP\diagpar-prof (kept
# between sequences so gf's programs stay warm; delete it when the lane stops).
param([Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Rows, [int]$Port = 5890)
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$out = Join-Path $here "out\$Tag"
New-Item -ItemType Directory $out -Force | Out-Null
$prof = Join-Path $env:TEMP 'diagpar-prof'
$log = Join-Path $out 'run.log'
$cmd = "node '$here\par.mjs' http://localhost:$Port '$out' '$prof' '$Rows' *> '$log'"
Set-Location $repo
pwsh -NoProfile -File (Join-Path $repo 'scripts\perf_lock.ps1') -Owner 'claude diag1206 parity' -What "parity rows $Tag ($Port)" -Cmd $cmd -MaxWaitMin 90
"exit $LASTEXITCODE"
