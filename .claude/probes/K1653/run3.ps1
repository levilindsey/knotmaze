# K1653 s1: the exactness pass after the kData fix, in one perf-lock window: does the skip fire (skipwhy), the
# site dumps on the fix build against master's (sitediff), then K1648's pixel sequence and its data check.
#   pwsh scripts/perf_lock.ps1 -Owner <o> -What <w> -Cmd "& '<this>'"
$ErrorActionPreference = 'Continue'
$here = $PSScriptRoot
Set-Location $here
$px = Join-Path $here 'out\px'
"== skipwhy $(Get-Date -Format HH:mm:ss)"
& node skipwhy.mjs http://localhost:5831 (Join-Path $here 'out\sites\prof_Dm1') '196lh5l&rp=gf&gfh=1' 2>&1 | Select-Object -Last 12
"== sites $(Get-Date -Format HH:mm:ss)"
& .\sites_batch.ps1 -Batch sites3.txt -Profile prof_Dm1
foreach ($pair in @(@('Dm1', 'Dg'), @('Am1', 'Ag'))) {
  "$($pair[0]) $($pair[1]): " + ((& node sitediff.mjs "out\sites\$($pair[0]).json" "out\sites\$($pair[1]).json" 2>&1) -join ' | ')
}
"== px $(Get-Date -Format HH:mm:ss)"
& .\pxrun.ps1 -Batch px1.txt -Profile ..\out\sites\prof_Dm1
foreach ($pair in @(@('fmA1', 'fmA2'), @('fmA1', 'ffA'), @('fmA4', 'ffA4'), @('mA', 'fA'))) {
  "pxdiff $($pair[0]) $($pair[1]): " + ((& python -I ..\K1648\pxdiff.py (Join-Path $px $pair[0]) (Join-Path $px $pair[1]) 2>&1 | Select-Object -Last 3) -join ' | ')
}
"== done $(Get-Date -Format HH:mm:ss)"
exit 0
