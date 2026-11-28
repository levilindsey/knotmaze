# K1604 s12: diag12.mjs on each kept profile (P then M), under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s12" -What "K1604 s12 diag" -Cmd "& '<this>'"
param([string]$Tags = 'P,M', [int]$Sec = 40, [string]$Suffix = '')
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$srv = @{}; foreach ($s in (Get-Content (Join-Path $out 'srv12.json') | ConvertFrom-Json)) { $srv[$s.tag] = $s }
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$env:SEC = "$Sec"
foreach ($tag in ($Tags -split ',')) {
  "== diag $tag $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $here 'diag12.mjs') (Join-Path $out "prof12$tag") (Join-Path $out "diag12_$tag$Suffix.json") "http://localhost:$($srv[$tag].port)/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(1600, "$_".Length)) }
}
exit 0
