# K1709: the stage-2 bar's Node runs on one checkout: both grids + the 83-seed load census.
#   pwsh .claude/probes/K1709/bar.ps1 -Root <checkout> -Tag <name>
# Outputs (untracked) in this folder's out/: grid1_<Tag>.jsonl, grid2_<Tag>.jsonl, and the
# census at <Root>/.claude/probes/diag1206/sleepers/out/k372_<Tag>.jsonl (copied here as load_<Tag>.jsonl).
param([string]$Root, [string]$Tag, [int]$Par = 4, [switch]$NoLoad, [switch]$NoGrid)
$here = $PSScriptRoot; $out = Join-Path $here 'out'; New-Item -ItemType Directory $out -Force | Out-Null
$jobs = Join-Path $here '..\K1698\load_jobs.json'
$t0 = Get-Date
$load = $null
if (-not $NoLoad) {
  $load = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $Root '.claude/probes/diag1206/sleepers/run_k372.ps1'), '-Jobs', $jobs, '-Tag', $Tag, '-Par', $Par) -NoNewWindow -PassThru -RedirectStandardOutput (Join-Path $out "load_$Tag.log") -RedirectStandardError (Join-Path $out "load_$Tag.err")
}
if (-not $NoGrid) {
  pwsh -NoProfile -File (Join-Path $here 'grid.ps1') -Root $Root -Set 1 -Out (Join-Path $out "grid1_$Tag.jsonl") -Tag "${Tag}_1"
  pwsh -NoProfile -File (Join-Path $here 'grid.ps1') -Root $Root -Set 2 -Out (Join-Path $out "grid2_$Tag.jsonl") -Tag "${Tag}_2"
}
if ($load) { $load | Wait-Process; Copy-Item (Join-Path $Root ".claude/probes/diag1206/sleepers/out/k372_$Tag.jsonl") (Join-Path $out "load_$Tag.jsonl") }
"bar $Tag done in $([int]((Get-Date) - $t0).TotalSeconds) s"
