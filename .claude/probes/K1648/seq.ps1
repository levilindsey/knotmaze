# K1648 s1: serve one or two builds, run a batch, stop the servers (call it under scripts/perf_lock.ps1).
#   & .\seq.ps1 -Serve "builds\sw:5830" -Batch sw.txt -Out out\sw
param([Parameter(Mandatory)][string[]]$Serve, [Parameter(Mandatory)][string]$Batch, [Parameter(Mandatory)][string]$Out, [int]$CapMin = 9)
$here = $PSScriptRoot
$ports = @()
try {
  foreach ($s in $Serve) { $b, $p = $s -split ':'; & "$here\serve.ps1" -Build (Join-Path $here $b) -Port ([int]$p); $ports += [int]$p }
  & "$here\run.ps1" -Batch (Join-Path $here $Batch) -Out (Join-Path $here $Out) -CapMin $CapMin
} finally {
  foreach ($p in $ports) { & "$here\serve.ps1" -Port $p -Stop }
}
