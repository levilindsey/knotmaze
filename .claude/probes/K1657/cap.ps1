# K1657 s1: the recount 1130 cap.ps1 plus -Extra (query suffix, e.g. &tlk=both for coloured threads) and -Patch (json
# [[find, replace], ...] applied to the gf look program, cap40pin PATCH). Pins (hash + view) from pins/<maze>/ (the recount's
# m0, master 263f801b1), so captures compare pixel for pixel with the recount's tiles and with each other.
#   pwsh cap.ps1 -Port 5780 -Tag m -Mazes A_6,A_7 [-Extra '&tlk=both'] [-Patch p.json] [-Prof out\p1]
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes,
      [string]$Prof = "out\prof1", [string]$Extra = "", [string]$Patch = "", [string]$PinRoot = "")
$here = $PSScriptRoot; $capTool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
if (-not $PinRoot) { $PinRoot = Join-Path $here "pins" }
$prof = Join-Path $here $Prof; New-Item -ItemType Directory $prof -Force | Out-Null
$env:PATCH = if ($Patch) { (Resolve-Path (Join-Path $here $Patch)).Path } else { $null }
$env:PATCHF = $null
if (-not $env:FRAME_TIMEOUT_MS) { $env:FRAME_TIMEOUT_MS = '480000' }
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $n = $maze.Substring(2); $q = "$n.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&bgs=0&fw=0$Extra"
  $outD = Join-Path $here "out\$Tag\$maze"; New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:SCENE = "1"; $env:DUMPGW = $null
  $pd = Join-Path $PinRoot $maze
  $hm = Select-String -Path (Join-Path $pd "cap.log") -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1
  if (-not $hm) { "== $Tag ${maze}: no pin in $pd"; continue }
  $env:HASH = $hm.Matches[0].Groups[1].Value; $env:PINVIEW = (Get-Content (Join-Path $pd "gf_b2view.txt") -TotalCount 1).Replace(',', ';')
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$($env:HASH)' q '$q'"
  & node $capTool "http://localhost:$Port" $outD $prof "$q" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"; exit 0
