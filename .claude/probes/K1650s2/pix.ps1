# K1650 s2: the pixel-identity runs (master, branch, master, branch) of pix.mjs, then pixcmp on the pairs. Run under the perf lock.
$dir = $PSScriptRoot
$q = "?1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off"
foreach ($r in @(@("m1", "http://[::1]:5852"), @("b1", "http://[::1]:5851"), @("m2", "http://[::1]:5852"), @("b2", "http://[::1]:5851"))) {
  Write-Output "=== $($r[0]) $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $dir "pix.mjs") $r[1] $q (Join-Path $dir "out\pix\$($r[0])") 2>&1 | Select-Object -Last 6
}
foreach ($p in @(@("m1", "b1"), @("m2", "b2"), @("m1", "m2"), @("b1", "b2"))) {
  Write-Output "--- $($p[0]) vs $($p[1])"
  & node (Join-Path $dir "pixcmp.mjs") (Join-Path $dir "out\pix\$($p[0])") (Join-Path $dir "out\pix\$($p[1])")
}
