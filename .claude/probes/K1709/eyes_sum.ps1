# K1709: compare two eyes.ps1 censuses: per set, kinks, min and median of the per-knot p50 hole (widths),
# kinks under 0.8, knots asleep; then the jobs whose min hole or kink count moved.
#   pwsh .claude/probes/K1709/eyes_sum.ps1 <eyes_a.jsonl> <eyes_b.jsonl>
param([string]$A, [string]$B)
function Load($p) {
  $m = @{}
  foreach ($line in [IO.File]::ReadLines((Resolve-Path $p).Path)) {
    if (-not $line.Trim()) { continue }
    $r = $line | ConvertFrom-Json
    $h = $r.fresh.holes
    $m[$r.id] = [pscustomobject]@{ id = $r.id; set = ($r.id -split '_')[0]; sleepT = $r.fresh.sleepT; n = $(if ($h) { $h.n } else { 0 }); min = $(if ($h) { $h.min } else { $null }); p50 = $(if ($h) { $h.p50 } else { $null }); below = $(if ($h) { $h.below08 } else { 0 }) }
  }
  $m
}
$ma = Load $A; $mb = Load $B
foreach ($set in ($ma.Values.set + $mb.Values.set | Sort-Object -Unique)) {
  $line = "{0,-6}" -f $set
  foreach ($m in @($ma, $mb)) {
    $rows = @($m.Values | Where-Object { $_.set -eq $set })
    $mins = @($rows | Where-Object { $null -ne $_.min } | ForEach-Object { $_.min })
    $p50s = @($rows | Where-Object { $null -ne $_.p50 } | ForEach-Object { $_.p50 } | Sort-Object)
    $kinks = ($rows | Measure-Object n -Sum).Sum; $below = ($rows | Measure-Object below -Sum).Sum
    $asleep = @($rows | Where-Object { $null -ne $_.sleepT }).Count
    $mn = if ($mins.Count) { ($mins | Measure-Object -Minimum).Minimum } else { 'na' }
    $md = if ($p50s.Count) { $p50s[[int][Math]::Floor($p50s.Count / 2)] } else { 'na' }
    $line += " | kinks {0,3} min {1,5} med {2,5} <0.8 {3,2} asleep {4}/{5}" -f $kinks, $mn, $md, $below, $asleep, $rows.Count
  }
  $line
}
"moved (id: n min p50 sleepT, A -> B):"
foreach ($id in ($ma.Keys | Sort-Object)) {
  $x = $ma[$id]; $y = $mb[$id]; if (-not $y) { "  $id missing in B"; continue }
  if ($x.n -ne $y.n -or $x.min -ne $y.min -or (($null -eq $x.sleepT) -ne ($null -eq $y.sleepT))) {
    "  {0}: {1} {2} {3} {4} -> {5} {6} {7} {8}" -f $id, $x.n, $x.min, $x.p50, $x.sleepT, $y.n, $y.min, $y.p50, $y.sleepT
  }
}
