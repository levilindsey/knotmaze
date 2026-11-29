# K1585 s1: capture A_3, A_4, A_6 and L (Levi's link) from an already-served build, rp=gf&gfh=1 (cap40pin.mjs: GF=1, B2=1).
#   pwsh cap.ps1 -Port 5770 -Tag m0 -Mazes A_3,L [-PinFrom m0] [-HashFrom m0] [-Prof out\prof1] [-PatchF f.json]
# -PinFrom pins each maze's view to <tag>'s gf_b2view.txt; -HashFrom reloads until the hash <tag>'s capture landed on.
# Outputs (untracked): .claude/probes/K1585/out/<Tag>/<Maze>/ (gf.png, gf_b2.png, gf_b2view.txt, sites_gf.json, cap.log).
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes,
      [string]$PinFrom = "", [string]$HashFrom = "", [string]$Prof = "out\prof1", [string]$Patch = "", [string]$PatchF = "", [string]$Extra = "",
      [switch]$Scene)
# -Scene: SCENE=1 DUMPGW=1 (scene_gf.json, gw_gf.json for the mirror; written after the last shot, pixels unchanged)
$here = $PSScriptRoot
$capTool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
$out = Join-Path $here "out"; $prof = Join-Path $here $Prof; New-Item -ItemType Directory $prof -Force | Out-Null
$Q = @{ 'L' = '3.FCBQ1H6L4-6NPbeg8HHN09w' }; foreach ($n in '3','4','5','6','7','8','9','a','b','c','d') { $Q["A_$n"] = "$n.FGH1HtvQeDjm6e4BII" }
$env:PATCH = if ($Patch) { (Resolve-Path (Join-Path $here $Patch)).Path } else { $null }
$env:PATCHF = if ($PatchF) { (Resolve-Path (Join-Path $here $PatchF)).Path } else { $null }
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $hashV = ''
  if ($HashFrom) { $hl = Join-Path $out "$HashFrom\$maze\cap.log"; $hm = if (Test-Path $hl) { Select-String -Path $hl -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1 }; if ($hm) { $hashV = $hm.Matches[0].Groups[1].Value } else { "== $Tag ${maze}: no hash in $hl, skipped"; continue } }
  $outD = Join-Path $out "$Tag\$maze"; New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:SCENE = if ($Scene) { "1" } else { $null }; $env:DUMPGW = if ($Scene) { "1" } else { $null }; $env:HASH = $hashV; $env:PINVIEW = $null
  if ($PinFrom) { $pv = Join-Path $out "$PinFrom\$maze\gf_b2view.txt"; if (Test-Path $pv) { $env:PINVIEW = (Get-Content $pv -TotalCount 1).Replace(',', ';') } }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$hashV' pin '$($env:PINVIEW)'"
  & node $capTool "http://127.0.0.1:$Port" $outD $prof "$($Q[$maze])&xp=off&am=instant&gfh=1&bgs=0&fw=0$Extra" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0
