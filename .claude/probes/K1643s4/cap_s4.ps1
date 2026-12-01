# K1643 s4: frozen-state captures of A_4 and L from a served build, cap16.ps1's recipe (K1604 s16: GF=1, B2=1,
# SCENE=1, SIMT 20, clocks pinned, reload until the physics hash matches) through cap_chan.mjs with WORKER=1: the
# physics worker and interpolation off, so rp=gf's snapshot channel can open (cap40pin loads with &phw=0, where it
# never can). Outputs (untracked): out/cap/<Tag>/<maze>/.
#   pwsh cap_s4.ps1 -Port 5851 -Tag wm1                          (master: first hash becomes the target)
#   pwsh cap_s4.ps1 -Port 5851 -Tag wm2 -HashFrom wm1 -PinFrom wm1 (the floor)
#   pwsh cap_s4.ps1 -Port 5850 -Tag ws4 -HashFrom wm1 -PinFrom wm1 (the branch)
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [string]$Mazes = "A_4,L",
  [string]$HashFrom = "", [string]$PinFrom = "", [switch]$InThread)
$here = $PSScriptRoot
$out = Join-Path $here "out\cap"
$tool = Join-Path $here "cap_chan.mjs"
$prof = Join-Path $env:TEMP ("k1643s4-cap-prof-" + $(if ($InThread) { "t" } else { "w" }))
$Q = @{ 'A_4' = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1'; 'L' = '3.FCBQ1H6L4-6NPbeg8HHN09w&xp=off&am=instant&gfh=1' }
foreach ($maze in ($Mazes -split ',')) {
  $outD = Join-Path $out "$Tag\$maze"
  New-Item -ItemType Directory $outD -Force | Out-Null
  $hashV = ''
  if ($HashFrom) {
    $hm = Select-String -Path (Join-Path $out "$HashFrom\$maze\cap.log") -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1
    if (-not $hm) { "== $Tag ${maze}: no hash in $HashFrom, skipped"; continue }
    $hashV = $hm.Matches[0].Groups[1].Value
  }
  $env:GF = '1'; $env:B2 = '1'; $env:SCENE = '1'; $env:DUMPGW = $null; $env:HASH = $hashV; $env:TRIES = '14'
  $env:WORKER = if ($InThread) { $null } else { '1' }
  $env:PINVIEW = $null
  if ($PinFrom) {
    $pv = Join-Path $out "$PinFrom\$maze\gf_b2view.txt"
    if (Test-Path $pv) { $env:PINVIEW = (Get-Content $pv -TotalCount 1).Replace(',', ';') }
  }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$hashV' pin '$($env:PINVIEW)'"
  & node $tool "http://localhost:$Port" $outD $prof "$($Q[$maze])&bgs=0&fw=0" 2>&1 | Tee-Object -FilePath (Join-Path $outD "cap.log") | Select-Object -Last 4
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
exit 0
