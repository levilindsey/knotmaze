# K1646 s3: the census captures, master (5955, tag b) then the candidate (5956, tag f, pinned to b's views and hashes),
# one perf-lock sequence each (run1.ps1, two streams). Servers already running (scripts/preview.ps1).
#   pwsh census.ps1 [-Mazes A_3,...] [-Log out/census.log]
param([string]$Mazes = 'A_3,A_4,A_5,A_6,A_7,A_a,A_c,A_d,D_1,L', [string]$Log = 'out/census.log', [string]$Tags = 'b,f')
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '../../../..')).Path
$run1 = Join-Path $here 'run1.ps1'
New-Item -ItemType Directory (Join-Path $here 'out') -Force | Out-Null
Set-Location $repo
foreach ($t in ($Tags -split ',')) {
  if ($t -eq 'b') { $cmd = "& '$run1' -Port 5955 -Tag b -Mazes '$Mazes' -HashFrom none -Streams 2" }
  else { $cmd = "& '$run1' -Port 5956 -Tag $t -Mazes '$Mazes' -PinFrom b -HashFrom b -Streams 2" }
  pwsh -NoProfile -File scripts/perf_lock.ps1 -Owner "k1646-s3" -What "census captures tag $t" -Cmd $cmd *>> (Join-Path $here $Log)
}
"CENSUS DONE $(Get-Date -Format HH:mm:ss)" | Out-File -Append -Encoding ASCII (Join-Path $here $Log)
