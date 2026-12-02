# K1643 s10: controls and a tiering check (run under scripts/perf_lock.ps1).
#   1. pmicro (s8) master against master: the pass bench's own noise floor (s9: C arm reads slow on D and L).
#   2. bench.ts master against master: the whole-step noise floor.
#   3. pmicro10 under `node --no-liftoff` (TurboFan from the first call): does wasm tier-up hide anything?
param([string]$Tag = "t2")
$ErrorActionPreference = "Stop"
$wt = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$cand = Join-Path $PSScriptRoot "cand"
$out = Join-Path $PSScriptRoot "out"
Set-Location $wt
$f = "$out\$Tag.txt"
"start $(Get-Date -Format o)" | Out-File -Encoding ascii $f
"== pmicro M vs M" | Out-File -Append -Encoding ascii $f
& node .claude/probes/K1643s8/pmicro.mjs .claude/probes/K1643s10/out $wt $wt 5 A,D,L 2>&1 | Out-File -Append -Encoding ascii $f
"== bench.ts M vs M" | Out-File -Append -Encoding ascii $f
& node scripts/run_node.mjs .claude/probes/K1643s8/bench.ts $wt $wt 3 40 A,D,L 2>&1 | Out-File -Append -Encoding ascii $f
"== pmicro10 --no-liftoff" | Out-File -Append -Encoding ascii $f
& node --no-liftoff .claude/probes/K1643s10/pmicro10.mjs .claude/probes/K1643s10/out $wt $cand 5 A,D,L 2>&1 | Out-File -Append -Encoding ascii $f
"end $(Get-Date -Format o)" | Out-File -Append -Encoding ascii $f
exit 0
