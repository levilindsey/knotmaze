# K1643 s3: gap-share probe runs (A, D, L) against one served probe build. Call under scripts/perf_lock.ps1.
param([Parameter(Mandatory)][int]$Port)
$here = $PSScriptRoot
$env:PROFILE = Join-Path $here "prof\warm"
$links = @(
  @("A", "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"),
  @("D", "196lh5l&rp=gf&gfh=1&snd=none"),
  @("L", "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none")
)
foreach ($l in $links) {
  $out = Join-Path $here "out\share$($l[0]).json"
  "$(Get-Date -Format HH:mm:ss) SHARE $($l[0]) :$Port"
  & node (Join-Path $here "gap_share.mjs") "http://localhost:$Port" $l[1] $out
  "  exit $LASTEXITCODE"
}
