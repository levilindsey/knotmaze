# K1604 s12, lock run A: a COLD load of master and of the port (each on a fresh profile it keeps, out/prof12<tag>,
# deleted first), polled until the compile worker is done and main's programs are all ready (cap 600 s), then a warm
# reload of each (cap 60 s). Needs srv12.ps1's servers. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s12" -What "K1604 s12 cold loads" -Cmd "& '<this>'"
param([string]$Tags = 'M,P', [int]$ColdSec = 600, [int]$WarmSec = 60)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$srv = @{}; foreach ($s in (Get-Content (Join-Path $out 'srv12.json') | ConvertFrom-Json)) { $srv[$s.tag] = $s }
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$env:UNTIL = '1'
foreach ($tag in ($Tags -split ',')) {
  $s = $srv[$tag]; $prof = Join-Path $out "prof12$tag"
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not $tag's preview" }
  if (Test-Path $prof) { [System.IO.Directory]::Delete($prof, $true) }
  New-Item -ItemType Directory $prof -Force | Out-Null
  $env:PROF = $prof
  $env:SEC = "$ColdSec"; "== cold $tag $($s.sha.Substring(0, 9)) $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $here 'load12.mjs') (Join-Path $out "load12_$tag.json") "http://localhost:$($s.port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(1500, "$_".Length)) }
  $env:SEC = "$WarmSec"; "== warm $tag $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $here 'load12.mjs') (Join-Path $out "load12w_$tag.json") "http://localhost:$($s.port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(1500, "$_".Length)) }
}
"RUN A DONE $(Get-Date -Format HH:mm:ss)"
exit 0
