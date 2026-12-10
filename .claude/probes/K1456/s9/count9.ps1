# K1456 S9: the mirror count on A_4, L and D_1 (count9.mjs), one kept profile, under the perf lock (run it through
# scripts/perf_lock.ps1). Outputs: out/count_<tag>.json and out/count_<tag>.log.
param([int]$Port = 5980, [string]$Stride = "1")
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot; $out = Join-Path $here "out"; New-Item -ItemType Directory $out -Force | Out-Null
$prof = Join-Path $env:TEMP "k1456s9-prof-count"
$links = [ordered]@{
  A4 = "4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1&phw=0&snd=none&am=instant"
  L  = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&phw=0&snd=none&am=instant"
  D1 = "1&tlk=border&rp=gf&gfh=1&phw=0&snd=none&am=instant"
}
foreach ($t in $links.Keys) {
  $s = Get-Date
  & node (Join-Path $here "count9.mjs") "http://127.0.0.1:$Port" $prof (Join-Path $out "count_$t.json") $links[$t] $Stride *> (Join-Path $out "count_$t.log")
  "$t exit $LASTEXITCODE in $([int]((Get-Date) - $s).TotalSeconds) s"
}
exit 0
