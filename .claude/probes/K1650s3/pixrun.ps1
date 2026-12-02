# K1650 s3: the win's pixel pairs (winpix.mjs), master 5853 / branch 5854, then pixcmp over w1,w2,w5,w30.
param([string[]]$Runs = @("m1", "b1", "b2", "m2"))
$dir = $PSScriptRoot; $q = "1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off"
foreach ($r in $Runs) {
  $port = if ($r.StartsWith("m")) { 5853 } else { 5854 }
  Write-Output "=== $r $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $dir "winpix.mjs") "http://[::1]:$port" $q (Join-Path $dir "out\wpix\$r") 2>&1 | Select-Object -Last 8
}
