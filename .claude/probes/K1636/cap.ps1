# K1636 s1: capture A-set mazes from an already-served build under rp=gf&gfh=1 (cap40pin.mjs: GF=1, B2=1).
#   pwsh cap.ps1 -Port 5740 -Tag m -Mazes A_3,A_6
# Each maze's first gf hash is its target (the two builds settle different mazes). Run under scripts/perf_lock.ps1.
# Outputs (untracked): .claude/probes/K1636/out/cap/<Tag>/<Maze>/ (gf.png, gf_b2.png, sites_gf.json, cap.log).
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes)
$here = $PSScriptRoot
$capTool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
$prof = Join-Path $here "prof_$Tag"
New-Item -ItemType Directory $prof -Force | Out-Null
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $n = $maze.Substring(2)
  $outD = Join-Path $here "out\cap\$Tag\$maze"
  New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:SCENE = $null; $env:DUMPGW = $null; $env:HASH = ""; $env:PINVIEW = $null; $env:PATCH = $null; $env:PATCHF = $null
  "== $Tag $maze $(Get-Date -Format HH:mm:ss)"
  & node $capTool "http://127.0.0.1:$Port" $outD $prof "$n.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&bgs=0&fw=0" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0
