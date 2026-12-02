# K1643 s10: the Node timings (run under scripts/perf_lock.ps1). M = this worktree (master's src), C = cand (the wasm pass).
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s10" -What "node benches" -Cmd "& '.claude/probes/K1643s10/node1.ps1' -Tag t1"
param([string]$Tag = "t1", [int]$Rounds = 3, [int]$Frames = 40, [int]$PRounds = 5)
$ErrorActionPreference = "Stop"
$wt = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$cand = Join-Path $PSScriptRoot "cand"
$out = Join-Path $PSScriptRoot "out"
Set-Location $wt
"start $(Get-Date -Format o)" | Out-File -Encoding ascii "$out\$Tag.txt"
& node scripts/run_node.mjs .claude/probes/K1643s8/bench.ts $wt $cand $Rounds $Frames A,D,L 2>&1 | Out-File -Append -Encoding ascii "$out\$Tag.txt"
& node .claude/probes/K1643s10/pmicro10.mjs .claude/probes/K1643s10/out $wt $cand $PRounds A,D,L 2>&1 | Out-File -Append -Encoding ascii "$out\$Tag.txt"
"end $(Get-Date -Format o)" | Out-File -Append -Encoding ascii "$out\$Tag.txt"
exit 0
