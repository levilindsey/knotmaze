# K1604 s12, lock run B, on the profiles run A warmed (out/prof12M, out/prof12P; tiers linked): gwMs and builds per
# 30 s (gwms12.mjs, M P M P), A_4's frame cost at rest with forced redraws (K1468 s2 rest_gpu.mjs, REDRAW=1, SEC 10,
# M P M P), then the port's captures of A_3, A_4, A_6 pinned to stage 11's m0 views and hashes (cap12.ps1, tag now).
# Needs srv12.ps1's servers. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s12" -What "K1604 s12 run B" -Cmd "& '<this>'"
param([string]$Steps = 'gw,perf,cap', [string]$Mazes = 'A_3,A_4,A_6')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $repo = (git -C $here rev-parse --show-toplevel).Trim(); $out = Join-Path $here 'out'
$srv = @{}; foreach ($s in (Get-Content (Join-Path $out 'srv12.json') | ConvertFrom-Json)) { $srv[$s.tag] = $s }
foreach ($s in $srv.Values) {
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$((Get-NetTCPConnection -LocalPort $s.port -State Listen | Select-Object -First 1).OwningProcess)").CommandLine
  if ($cmd -notlike "*$($s.root)*") { throw "listener on $($s.port) is not $($s.tag)'s preview" }
}
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
Push-Location $repo
try {
  if ($Steps -match 'gw') {
    $env:SEC = '30'; $i = 0
    foreach ($tag in 'M', 'P', 'M', 'P') {
      $i++; "== gw $i $tag $(Get-Date -Format HH:mm:ss)"
      & node (Join-Path $here 'gwms12.mjs') (Join-Path $out "prof12$tag") (Join-Path $out "gwms12_${i}_$tag.json") "http://localhost:$($srv[$tag].port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(700, "$_".Length)) }
    }
  }
  if ($Steps -match 'perf') {
    $env:SEC = '10'; $env:REDRAW = '1'; $i = 0
    foreach ($tag in 'M', 'P', 'M', 'P') {
      $i++; "== perf $i $tag $(Get-Date -Format HH:mm:ss)"
      & node .claude/probes/K1468/s2/rest_gpu.mjs (Join-Path $out "prof12$tag") (Join-Path $out "perf12_${i}_$tag.json") 1 "http://localhost:$($srv[$tag].port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(400, "$_".Length)) }
    }
    $env:REDRAW = $null
  }
  if ($Steps -match 'cap') {
    "== cap now $(Get-Date -Format HH:mm:ss)"
    & pwsh -NoProfile -File (Join-Path $here 'cap12.ps1') -Port $srv['P'].port -Tag now -Mazes $Mazes -Prof 'out\prof12P' -PinFrom m0 -HashFrom m0 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(600, "$_".Length)) }
  }
} finally { Pop-Location }
"RUN B DONE $(Get-Date -Format HH:mm:ss)"
exit 0
