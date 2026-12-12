# K1773 s2: bench_w.ts on A and L (run through scripts/perf_lock.ps1). Outputs to out\<Tag>_<link>.txt.
#   & node_bench.ps1 -Tag <t> [-Rounds 3] [-Check] [-Links A,L] [-RootC <mk.ps1 -Out>]
param(
  [string]$Tag = 'nb',
  [int]$Rounds = 3,
  [switch]$Check,
  [string[]]$Links = @('A', 'L'),
  [string]$RootC = (Join-Path $env:TEMP 'k1773s2-wasm')
)
$wt = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
Set-Location $wt
$outDir = Join-Path $PSScriptRoot 'out'
New-Item -ItemType Directory $outDir -Force | Out-Null
if ($Check) { $env:K1773_CHECK = '1' } else { $env:K1773_CHECK = $null }
$fail = 0
foreach ($l in $Links) {
  $f = Join-Path $outDir "${Tag}_$l.txt"
  node scripts/run_node.mjs .claude/probes/K1773/s2kit/bench_w.ts $wt $RootC $Rounds $l *> $f
  if ($LASTEXITCODE) { $fail++ }
  Get-Content $f | Select-String -Pattern 'SUMMARY|digest|FIRST|NOT REPEATABLE|Error' | ForEach-Object { $_.Line }
}
$env:K1773_CHECK = $null
exit $fail
