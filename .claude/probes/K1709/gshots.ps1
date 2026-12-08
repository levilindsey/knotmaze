# K1709: the maze goldens' before | after pictures (gshot.mjs), base on -BasePort, the new build on -GatePort.
# The crop points are the base state's most-moved particle (golden_dump.ts --cmp, xyA); -GurPts adds more
# x3 crops of the user rect from the same loads (gshot.mjs env PTS, "x,y;x,y").
#   pwsh .claude/probes/K1709/gshots.ps1 -BasePort 5980 -GatePort 5981
#   s2b: ... -NewName short8 -Dir out\shots_s2b -Extra '&phw=0' -GurX 8.85 -GurY 1.93 -GurPts '9.17,-0.72;1.31,10.76'
# Outputs in <Dir>/<link>_<build>_{x1,x3}.png (+ _p<k>_x3.png) + .json; a log line per shot in <Dir>/log.txt.
param([int]$BasePort = 5980, [int]$GatePort = 5981, [string]$NewName = 'gate', [string]$Dir = 'out\shots',
  [string]$Extra = '', [double]$GurX = 1.31, [double]$GurY = 10.76, [string]$GurPts = '', [string]$Only = '',
  [string]$GurPtsNew = '')  # -GurPtsNew: the new build's own points for the -GurPts crops (the same material, pairpick.ts)
$dir = Join-Path $PSScriptRoot $Dir; New-Item -ItemType Directory $dir -Force | Out-Null
$log = Join-Path $dir 'log.txt'
$ur = '?s=1471kin&gs=8&rep=1&bd=1&sm=.25&ga=0&tw=.64&gap=.12&cr=2.4&fl=0&fw=0&fv=1.15&vol=.18&hs=312&pal=moss&pc=6c644c&as=2.1&de=0&ded=.25&am=instant&snd=none'
$links = @(
  @{ name = 'g7'; q = '?7&gs=8&am=instant&snd=none&fw=0'; x = 9.68; y = 5.87; pts = '' },
  @{ name = 'gur'; q = $ur; x = $GurX; y = $GurY; pts = $GurPts }
)
foreach ($l in $links) {
  if ($Only -and $l.name -ne $Only) { continue }  # -Only g7|gur: one link's pair
  foreach ($b in @(@{ n = 'base'; p = $BasePort }, @{ n = $NewName; p = $GatePort })) {
    $url = "http://localhost:$($b.p)/$($l.q)$Extra"
    $pre = Join-Path $dir "$($l.name)_$($b.n)"
    $env:PTS = if ($l.name -eq 'gur' -and $b.n -ne 'base' -and $GurPtsNew) { $GurPtsNew } else { $l.pts }
    $r = node (Join-Path $PSScriptRoot 'gshot.mjs') $url $pre $l.x $l.y 12000 2>&1 | Select-Object -Last 1
    "$($l.name) $($b.n) $r" | Add-Content $log
  }
}
Remove-Item Env:PTS -ErrorAction SilentlyContinue
Get-Content $log -Tail 4
