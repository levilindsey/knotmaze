# K1604 s13: the first-draw bisect. Runs cdraw13.mjs (cold link + first draw, fresh profile per run) on each variant's
# sources, in sequence; call it under the perf lock. Each job is "<label>|<sources file in out/>|<idx,idx>"; output
# out/cd13_<label>.json and one line per program to stdout. Env CAP passes through.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1604 s13" -What "bisect" -Cmd "& '<this>' -Jobs 'M|k11src_M.json|2','P|v_final.json|1,2'"
param([string[]]$Jobs)
$here = $PSScriptRoot; $out = Join-Path $here 'out'
foreach ($j in $Jobs) {
  $label, $src, $ix = $j -split '\|'
  "== $label $(Get-Date -Format HH:mm:ss) $src [$ix]"
  & node (Join-Path $here 'cdraw13.mjs') (Join-Path $out $src) (Join-Path $out "cd13_$label.json") $ix 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(500, "$_".Length)) }
}
"BISECT DONE $(Get-Date -Format HH:mm:ss)"
exit 0
