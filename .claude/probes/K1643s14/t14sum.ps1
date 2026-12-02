# K1643 s14: summarize the t14 batch. Profiled rows: flowRender and the sampling functions in ms per rest frame
# (incl12.cjs over the rest phase's CPU profile, frames = rest.frames); every row: rest fps, rafMs mean,
# appCostMsPerFrame, CDP script ms and main busy %.
#   pwsh .claude/probes/K1643s14/t14sum.ps1 [-Dir <out\t14>]
param([string]$Dir = "")
$here = $PSScriptRoot
if (-not $Dir) { $Dir = Join-Path $here "out\t14" }
$incl = Join-Path (Split-Path $here) "K1643s12\incl12.cjs"
$fns = "flowRender,sampleOpenSpline,sampleClosedSpline,evalSegment,fillSegment,updateGaps"
foreach ($n in "pA1", "pB1", "pB2", "pA2", "sA1", "sB1", "tA1", "tB1", "tB2", "tA2") {
  $j = Join-Path $Dir "$n.json"
  if (-not (Test-Path $j)) { "$n : missing"; continue }
  $r = (Get-Content $j -Raw | ConvertFrom-Json).rest
  if (-not $r) { "$n : no rest phase"; continue }
  "$n : frames $($r.frames) fps $($r.fps) rafMs $($r.rafMs.mean) (p95 $($r.rafMs.p95)) app $($r.appCostMsPerFrame) script $($r.cdp.scriptMs) busy $($r.cdp.mainBusyPct)% plucks $($r.plucks) lost $($r.lost) asleep $($r.asleep)"
  $cp = "$j.main.rest.cpuprofile"
  if (Test-Path $cp) { node $incl $cp $r.frames $fns | Select-Object -Skip 1 | ForEach-Object { "    $_" } }
}
