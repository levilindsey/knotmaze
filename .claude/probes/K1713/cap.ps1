# K1713 s1: capture mazes from an already-served build with cap.mjs (gf only, border shot + FILL + B2, DSF 2), one state
# per maze (first run: -HashFrom none; later runs: -HashFrom <tag> and -PinFrom <tag> so two builds compare pixel for pixel).
#   pwsh cap.ps1 -Port 5960 -Tag m0 -Mazes A_4,D_1 [-HashFrom none|<tag>] [-PinFrom <tag>] [-Patch dbg.json] [-Extra "&gsh=background"]
# Run it under scripts/perf_lock.ps1 (see run.ps1). Outputs (untracked): out/<Tag>/<Maze>/.
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes, [string]$HashFrom = "none", [string]$PinFrom = "", [string]$Patch = "", [string]$Extra = "")
$here = $PSScriptRoot
$capTool = Join-Path $here "cap.mjs"
$prof = Join-Path $env:TEMP "k1713-prof"
New-Item -ItemType Directory $prof -Force | Out-Null
$M = @{}
foreach ($n in '3','4','5','6','7') { $M["A_$n"] = "$n.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1" }
foreach ($n in '1','2') { $M["D_$n"] = "$n&xp=off&am=instant&gfh=1&tlk=border" }
$M['L'] = '3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&gfh=1'
$env:PATCH = if ($Patch) { (Resolve-Path (Join-Path $here $Patch)).Path } else { $null }
$env:PATCHF = $null
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $q0 = $M[$maze]; $hashV = ''
  if ($HashFrom -ne 'none') {
    $hl = Join-Path $here "out\$HashFrom\$maze\cap.log"
    $hm = if (Test-Path $hl) { Select-String -Path $hl -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1 } else { $null }
    if (-not $hm) { "== $Tag ${maze}: no hash in $hl, skipped"; continue }
    $hashV = $hm.Matches[0].Groups[1].Value
  }
  $outD = Join-Path $here "out\$Tag\$maze"
  New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:FILL = "1"; $env:SCENE = $null; $env:DUMPGW = $null; $env:HASH = $hashV; $env:PINVIEW = $null; $env:SIMT = $null
  if ($PinFrom) { $pv = Join-Path $here "out\$PinFrom\$maze\gf_b2view.txt"; if (Test-Path $pv) { $env:PINVIEW = (Get-Content $pv -TotalCount 1).Replace(',', ';') } }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$hashV' pin '$($env:PINVIEW)'"
  & node $capTool "http://localhost:$Port" $outD $prof "$q0&bgs=0&fw=0$Extra" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0