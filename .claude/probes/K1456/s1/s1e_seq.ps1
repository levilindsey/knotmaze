# K1456 S1e: several s1e_run.ps1 runs in one perf-lock hold. Each run is "<link>:<look>:<tag=url>,<tag=url>,...";
# a run starts only while the hold is under -HoldMin minus its cap (one sequence stays under 25 min).
#   & .\s1e_seq.ps1 -Out <dir> -Prof <profileDir> -Runs 'A_4:fill:m=..,c2=..,m2=..','L:fill:m=..,c2=..' -CapMin 8 -HoldMin 24
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof, [Parameter(Mandatory)][string[]]$Runs,
  [int]$CapMin = 8, [int]$HoldMin = 24)
$t0 = Get-Date
foreach ($r in $Runs) {
  $parts = $r.Split(":", 3); $left = $HoldMin - ((Get-Date) - $t0).TotalMinutes
  if ($left -lt $CapMin) { "$(Get-Date -Format HH:mm:ss) SKIP $($parts[0]) $($parts[1]) ($([int]$left) min left in the hold)"; continue }
  & (Join-Path $PSScriptRoot "s1e_run.ps1") -Out $Out -Prof $Prof -Link $parts[0] -Look $parts[1] -Builds $parts[2].Split(",") -CapMin $CapMin
}
$global:LASTEXITCODE = 0
