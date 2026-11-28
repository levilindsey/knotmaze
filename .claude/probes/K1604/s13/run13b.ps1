# K1604 s13: s12's run12b.ps1 on explicit jobs: gwms12.mjs (30 s: gwMs, builds) and K1468's rest_gpu.mjs (10 s,
# REDRAW: frame time and interval) on A_4, the jobs in the order given (alternate master and port). Each job is
# "<label>|<warmed profile dir>|<port>"; outputs out/gw13_<i>_<label>.json and out/perf13_<i>_<label>.json.
# Call it under the perf lock.  -Steps gw,perf
param([string[]]$Jobs, [string]$Steps = 'gw,perf')
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
Push-Location $repo
try {
  if ($Steps -match 'gw') {
    $env:SEC = '30'; $i = 0
    foreach ($j in $Jobs) {
      $label, $prof, $port = $j -split '\|'; $i++; "== gw $i $label $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $repo '.claude/probes/K1604/s12/gwms12.mjs') $prof (Join-Path $out "gw13_${i}_$label.json") "http://localhost:$port/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(400, "$_".Length)) }
    }
  }
  if ($Steps -match 'perf') {
    $env:SEC = '10'; $env:REDRAW = '1'; $i = 0
    foreach ($j in $Jobs) {
      $label, $prof, $port = $j -split '\|'; $i++; "== perf $i $label $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $repo '.claude/probes/K1468/s2/rest_gpu.mjs') $prof (Join-Path $out "perf13_${i}_$label.json") 1 "http://localhost:$port/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(300, "$_".Length)) }
    }
    $env:REDRAW = $null
  }
} finally { Pop-Location }
"RUN 13B DONE $(Get-Date -Format HH:mm:ss)"
exit 0
