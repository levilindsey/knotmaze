# K1709 s3b: compare two bar.ps1 runs (grid1/grid2/load jsonl in out/, by tag) - one summary line per set,
# then the cases newly awake, newly torn or with torn changed, and load seeds whose first sleep moved over 1 s.
#   pwsh .claude/probes/K1709/cmp.ps1 -Base short8 -New own1 [-BaseDir <out dir of the base>] [-Ids L_1w,...]
param([string]$Base, [string]$New, [string]$BaseDir = '', [string[]]$Ids = @())
$out = Join-Path $PSScriptRoot 'out'
if (-not $BaseDir) { $BaseDir = $out }
function Read-Jsonl([string]$p) { if (Test-Path $p) { Get-Content $p | Where-Object { $_.Trim() } | ForEach-Object { $_ | ConvertFrom-Json } } else { @() } }
function Med($xs) { $s = @($xs | Sort-Object); if ($s.Count -eq 0) { return $null }; $s[[int][Math]::Floor(($s.Count - 1) / 2)] }
foreach ($g in 'grid1', 'grid2') {
  $a = Read-Jsonl (Join-Path $BaseDir "${g}_$Base.jsonl"); $b = Read-Jsonl (Join-Path $out "${g}_$New.jsonl")
  foreach ($pair in @(@($Base, $a), @($New, $b))) {
    $rows = $pair[1]; $sl = @($rows | Where-Object { $null -ne $_.sleptAfter } | ForEach-Object { [double]$_.sleptAfter })
    $aw = @($rows | Where-Object { $null -eq $_.sleptAfter }).Count; $tn = ($rows | Measure-Object torn -Sum).Sum
    "$g $($pair[0]): n $(@($rows).Count) awake $aw torn $tn median $(Med $sl) slowest $(($sl | Measure-Object -Maximum).Maximum)"
  }
  $ka = @{}; foreach ($r in $a) { $ka["$($r.q) R$($r.R) F$($r.F)"] = $r }
  foreach ($r in $b) {
    $k = "$($r.q) R$($r.R) F$($r.F)"; $o = $ka[$k]
    if ($null -eq $o) { continue }
    $na = ($null -eq $r.sleptAfter) -and ($null -ne $o.sleptAfter); $fx = ($null -ne $r.sleptAfter) -and ($null -eq $o.sleptAfter)
    if ($na) { "  NEWLY AWAKE $k (base $($o.sleptAfter))" }
    if ($fx) { "  now asleep $k at $($r.sleptAfter)" }
    if ($r.torn -ne $o.torn) { "  torn $k $($o.torn) -> $($r.torn)" }
  }
}
$la = Read-Jsonl (Join-Path $BaseDir "load_$Base.jsonl"); $lb = Read-Jsonl (Join-Path $out "load_$New.jsonl")
$ma = @{}; foreach ($r in $la) { $ma["$($r.id)|$($r.mode)"] = $r }
$aw = 0; $na = 0; $moved = @()
foreach ($r in $lb) {
  $o = $ma["$($r.id)|$($r.mode)"]; if (-not $r.asleep) { $aw++ }
  if ($null -eq $o) { continue }
  if ((-not $r.asleep) -and $o.asleep) { $na++; "  LOAD NEWLY AWAKE $($r.id) $($r.mode) $($r.query)" }
  if ($null -ne $r.firstSleep -and $null -ne $o.firstSleep -and [Math]::Abs($r.firstSleep - $o.firstSleep) -gt 1) { $moved += "$($r.id) $($r.mode) $($o.firstSleep)->$($r.firstSleep)" }
  if ($Ids -contains $r.id) { "  id $($r.id) $($r.mode) $($r.query): firstSleep $($o.firstSleep) -> $($r.firstSleep), asleep $($o.asleep) -> $($r.asleep)" }
}
"load $Base n $(@($la).Count) awake $(@($la | Where-Object { -not $_.asleep }).Count); $New n $(@($lb).Count) awake $aw newly $na"
"  first sleep moved >1 s: $($moved.Count)"; $moved | Select-Object -First 12 | ForEach-Object { "    $_" }
