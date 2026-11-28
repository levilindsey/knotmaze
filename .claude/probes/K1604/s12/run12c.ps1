# K1604 s12, lock run C: cold link times (ctime.mjs, a fresh profile per run, deleted after) of master's and the
# port's programs as their loads captured them (out/load12_M.json, out/load12_P.json), alternated by group:
# M then P for each group in -Groups ("1,2,10,11;0,9": the tiers, then the full programs). Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s12" -What "K1604 s12 run C" -Cmd "& '<this>'"
param([string]$Groups = '1,2,10,11;0,9', [int]$Cap = 400, [string]$Order = 'M,P')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$env:CAP = "$Cap"; $g = 0
foreach ($grp in ($Groups -split ';')) {
  $g++
  foreach ($tag in ($Order -split ',')) {
    "== ctime g$g $tag [$grp] $(Get-Date -Format HH:mm:ss)"
    & node (Join-Path $here 'ctime.mjs') (Join-Path $out "load12_$tag.json") (Join-Path $out "ctime12_g${g}_$tag.json") $grp 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(300, "$_".Length)) }
  }
}
"RUN C DONE $(Get-Date -Format HH:mm:ss)"
exit 0
