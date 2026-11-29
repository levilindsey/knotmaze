# K1632 s1: capture A_3, A_4, A_6 and L (Levi's ?3.FCBQ1H6L4-6NPbeg8HHN09w) from an already-served build under
# rp=gf&gfh=1 (cap40pin.mjs: GF=1, B2=1, SCENE=1 for the mirror, DUMPGW=1 for the gap table).
#   pwsh cap.ps1 -Port 5761 -Tag m0 -Mazes A_3,A_4,A_6,L [-PinFrom m0] [-PatchF p.json]
# -PinFrom <tag>: each maze's physics hash AND still view are that tag's (cap.log 'done <hash>', gf_b2view.txt), so two
# builds compare pixel for pixel. Without it each maze's first gf hash is its target. Run under scripts/perf_lock.ps1.
# Outputs (untracked): .claude/probes/K1632/out/cap/<Tag>/<Maze>/ (gf.png, gf_b2.png, scene_gf.json, sites_gf.json, cap.log).
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes,
  [string]$PinFrom = "", [string]$PatchF = "", [string]$Prof = "")
$here = $PSScriptRoot
$capTool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
$prof = Join-Path $here $(if ($Prof) { $Prof } else { "out\prof_$Port" })
New-Item -ItemType Directory $prof -Force | Out-Null
$Q = @{ 'A_3' = '3.FGH1HtvQeDjm6e4BII'; 'A_4' = '4.FGH1HtvQeDjm6e4BII'; 'A_6' = '6.FGH1HtvQeDjm6e4BII'; 'L' = '3.FCBQ1H6L4-6NPbeg8HHN09w' }
$env:PATCHF = if ($PatchF) { (Resolve-Path (Join-Path $here $PatchF)).Path } else { $null }
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $outD = Join-Path $here "out\cap\$Tag\$maze"
  New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:SCENE = "1"; $env:DUMPGW = "1"; $env:HASH = ""; $env:PINVIEW = $null; $env:PATCH = $null
  if ($PinFrom) {
    $pd = Join-Path $here "out\cap\$PinFrom\$maze"
    $hm = Select-String -Path (Join-Path $pd "cap.log") -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1
    if (-not $hm) { "== $Tag ${maze}: no hash in $pd, skipped"; continue }
    $env:HASH = $hm.Matches[0].Groups[1].Value
    $env:PINVIEW = (Get-Content (Join-Path $pd "gf_b2view.txt") -TotalCount 1).Replace(',', ';')
  }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$($env:HASH)'"
  & node $capTool "http://127.0.0.1:$Port" $outD $prof "$($Q[$maze])&xp=off&am=instant&gfh=1&bgs=0&fw=0" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0
