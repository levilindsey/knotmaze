# recount 1130: capture mazes from a served build (cap40pin.mjs: GF=1,B2=1,SCENE=1). Query = A_n link, rp=gf&gfh=1.
#   pwsh cap.ps1 -Port 5800 -Tag m0 -Mazes A_3,A_4 [-PinRoot <dir>] [-Prof <dir>]
# -PinRoot: a dir holding <maze>/cap.log ('done <hash>') and <maze>/gf_b2view.txt: pins hash AND view (two builds compare px for px).
param([Parameter(Mandatory)][int]$Port,[Parameter(Mandatory)][string]$Tag,[Parameter(Mandatory)][string]$Mazes,[string]$PinRoot="",[string]$Prof="out\prof_x",[string]$Gw="")
$here=$PSScriptRoot; $capTool="C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1482\s40\cap40pin.mjs"
$prof=Join-Path $here $Prof; New-Item -ItemType Directory $prof -Force|Out-Null
foreach($maze in ($Mazes -split ',')){
  $maze=$maze.Trim(); if(-not $maze){continue}
  $n=$maze.Substring(2); $q="$n.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&bgs=0&fw=0"
  $outD=Join-Path $here "out\$Tag\$maze"; New-Item -ItemType Directory $outD -Force|Out-Null
  $env:GF="1";$env:B2="1";$env:SCENE="1";$env:DUMPGW=$(if($Gw){"1"}else{$null});$env:HASH="";$env:PINVIEW=$null;$env:PATCH=$null;$env:PATCHF=$null
  if($PinRoot){ $pd=Join-Path $PinRoot $maze
    $hm=Select-String -Path (Join-Path $pd "cap.log") -Pattern 'done ([0-9a-f]{8})'|Select-Object -Last 1
    if(-not $hm){"== $Tag ${maze}: no pin in $pd";continue}
    $env:HASH=$hm.Matches[0].Groups[1].Value; $env:PINVIEW=(Get-Content (Join-Path $pd "gf_b2view.txt") -TotalCount 1).Replace(',',';') }
  "== $Tag $maze $(Get-Date -Format HH:mm:ss) hash '$($env:HASH)'"
  & node $capTool "http://localhost:$Port" $outD $prof "$q" 2>&1|Tee-Object -FilePath (Join-Path $outD "cap.log")|Select-Object -Last 2
}
"CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"; exit 0
