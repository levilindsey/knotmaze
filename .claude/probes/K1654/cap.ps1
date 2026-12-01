# K1654 s1: K1656's cap.ps1 cut to A_4 and L, pins, hashes, outputs and profiles all under this dir's out/.
#   pwsh cap.ps1 -Port 5851 -Tag m1 -Mazes A_4,L -HashFrom none -Prof profM     (the first master capture: its hashes)
#   pwsh cap.ps1 -Port 5852 -Tag b -Mazes A_4,L -PinFrom m1 -HashFrom m1 -Prof profB
# Checks that the listener on -Port is the preview named -Root first. Run under scripts/perf_lock.ps1.
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Root,
      [string]$Mazes = "A_4,L", [string]$PinFrom = "", [string]$HashFrom = "none", [string]$Prof = "prof")
$here = $PSScriptRoot; $out = Join-Path $here "out"
$capTool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
$c = Get-NetTCPConnection -LocalPort $Port -State Listen | Select-Object -First 1
$cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)").CommandLine
if ($cmd -notlike "*$Root*") { "listener on $Port is not ${Root}: $cmd"; exit 1 }
$prof = Join-Path $out $Prof
New-Item -ItemType Directory $prof -Force | Out-Null
$M = @{ 'A_4' = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1'; 'L' = '3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&gfh=1' }
foreach ($maze in ($Mazes -split ',')) {
  $maze = $maze.Trim(); if (-not $maze) { continue }
  $hashV = ''
  if ($HashFrom -ne 'none') {
    $hl = Join-Path $out "$HashFrom\$maze\cap.log"
    $hm = if (Test-Path $hl) { Select-String -Path $hl -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1 } else { $null }
    if (-not $hm) { "== $Tag ${maze}: no hash in $hl, skipped"; continue }
    $hashV = $hm.Matches[0].Groups[1].Value
  }
  $outD = Join-Path $out "$Tag\$maze"
  New-Item -ItemType Directory $outD -Force | Out-Null
  $env:GF = "1"; $env:B2 = "1"; $env:SCENE = "1"; $env:DUMPGW = "1"; $env:HASH = $hashV; $env:PINVIEW = $null
  if ($PinFrom) { $pv = Join-Path $out "$PinFrom\$maze\gf_b2view.txt"; if (Test-Path $pv) { $env:PINVIEW = (Get-Content $pv -TotalCount 1).Replace(',', ';') } }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$hashV' pin '$($env:PINVIEW)'"
  & node $capTool "http://localhost:$Port" $outD $prof "$($M[$maze])&bgs=0&fw=0" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 3
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0
