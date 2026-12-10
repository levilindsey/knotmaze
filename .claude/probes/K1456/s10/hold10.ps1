# K1456 S10: one perf-lock hold that runs S10's check steps in order while they fit a budget (minutes, default 19:
# the brief's 20 min hold cap), each on the kept warm profiles; a step whose estimate no longer fits is skipped and
# named on a DEFERRED line. Each step's whole output goes to out\hold-<step>.log; its summary lines are printed.
# Call through scripts/perf_lock.ps1.
#   & .\hold10.ps1 -Steps cap,ov,drag,r10,rev,gl [-Budget 19]
param([Parameter(Mandatory)][string[]]$Steps, [double]$Budget = 19)
$here = $PSScriptRoot
$B = Join-Path $env:TEMP "k1456s10-b"; $M = "352d60f29"; $S = "d8bfea421"
$o = Join-Path $here "out"
$t0 = Get-Date
$Steps = @($Steps | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$est = @{ cap = 8; ov = 4; drag = 7; r10 = 6; rev = 8; gl = 9 }
$pat = @{ cap = '^PX|REFUSED|MISSING|KILLED'; ov = '::'; drag = '.'; r10 = 'MEDIAN|refused|stamp'; rev = 'PX|REFUSED|refused|KILLED'; gl = 'PAIR|REFUSED|GL10|KILLED|refused' }
foreach ($st in $Steps) {
  $used = ((Get-Date) - $t0).TotalMinutes
  $left = $Budget - $used
  if ($est[$st] -gt $left) { "DEFERRED $st (est $($est[$st]) min, $([Math]::Round($left, 1)) min left)"; continue }
  $cap = [int][Math]::Max(2, [Math]::Floor($left))
  "$(Get-Date -Format HH:mm:ss) STEP $st (cap $cap min)"
  $log = Join-Path $o "hold-$st.log"
  switch ($st) {
    "cap" { & (Join-Path $here "cap10.ps1") -Root $B -M $M -S $S -Port 5975 -Prof (Join-Path $env:TEMP "k1456s10-prof-cap") -OutName cap -CapMin $cap *> $log }
    "ov" { & (Join-Path $here "ov10.ps1") -Root $B -S $S *> $log }
    "drag" { & (Join-Path $here "drag10.ps1") -Root $B -Tags "m=$M", "s=$S" -Out (Join-Path $o "drag") -Port 5978 -NoWarm *> $log }
    "r10" { & (Join-Path $here "r10.ps1") -Root $B -Tags "m=$M", "s=$S" -Out (Join-Path $o "r10") -Port 5978 *> $log }
    "rev" { & (Join-Path $here "..\s6\revpin.ps1") -Root $B -Tags "m=$M", "s=$S" -Out (Join-Path $o "rev") -Port 5978 -Fr "0.3,0.5,0.7" -ProfM (Join-Path $env:TEMP "k1456s10-prof-a4-m") -ProfS (Join-Path $env:TEMP "k1456s10-prof-a4-s") *> $log }
    "gl" { & (Join-Path $here "gl10.ps1") -Root $B -M $M -S $S -Port 5979 -CapMin $cap *> $log }
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match $pat[$st] } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
  "$(Get-Date -Format HH:mm:ss) END $st"
}
"hold used $([Math]::Round(((Get-Date) - $t0).TotalMinutes, 1)) min"
$global:LASTEXITCODE = 0
