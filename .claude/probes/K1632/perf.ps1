# K1632 s1: A_4's rest-state build cost, master vs stage, M S M S (K1633's prof28b.mjs: gwMs p50, n of gwMs over
# 30 s = builds), each build on its own warmed capture profile (out\prof_<port>). Run under scripts/perf_lock.ps1.
#   pwsh perf.ps1 -MPort 5761 -SPort 5762
param([int]$MPort = 5761, [int]$SPort = 5762)
$here = $PSScriptRoot
$tool = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1633\prof28b.mjs"
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$env:SEC = '30'
$i = 0
foreach ($tag in 'M', 'S', 'M', 'S') {
  $i++; $port = if ($tag -eq 'M') { $MPort } else { $SPort }
  $outF = Join-Path $here "out\perf_${i}_$tag.json"
  "== $i $tag port $port $(Get-Date -Format HH:mm:ss)"
  & node $tool (Join-Path $here "out\prof_$port") $outF "http://127.0.0.1:$port/?$q" 2>&1 | Out-Null
  if (Test-Path $outF) { $j = Get-Content $outF -Raw | ConvertFrom-Json; "   stamp $($j.stamp) gwMs p50 $($j.gwMs.p50) builds $($j.gwMs.n) lost $($j.contextLost)" } else { "   no output" }
}
"PERF DONE $(Get-Date -Format HH:mm:ss)"
