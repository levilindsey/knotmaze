# K1604 s13: draw13.mjs runs in sequence (call under the perf lock). Each job is "<label>|<profile dir>|<port>";
# output out/draw13_<label>.json, the summary to stdout. Env SEC passes through (default 40).
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s13" -What "draw13 runs" -Cmd "& '<this>' -Jobs 'A1|<prof>|5705','A2|<prof>|5705'"
param([string[]]$Jobs, [int]$Sec = 40, [string]$Q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none')
$here = $PSScriptRoot; $out = Join-Path $here 'out'; $env:SEC = "$Sec"
foreach ($j in $Jobs) {
  $label, $prof, $port = $j -split '\|'
  if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) { "SKIP ${label}: nothing on $port"; continue }
  "== $label $(Get-Date -Format HH:mm:ss) prof $(Split-Path $prof -Leaf) port $port"
  & node (Join-Path $here 'draw13.mjs') $prof (Join-Path $out "draw13_$label.json") "http://localhost:$port/?$Q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(700, "$_".Length)) }
}
"DONE $(Get-Date -Format HH:mm:ss)"
exit 0
