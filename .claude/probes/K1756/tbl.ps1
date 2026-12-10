# K1756 s1: the where-the-time-goes loads (tl.mjs), each on a fresh profile, under the perf lock. Lines: label|throttle|url.
#   pwsh -File tbl.ps1 -Out <dir> -Runs 'p1|1|http://localhost:5980/inst/?daily=1', ...
param([string]$Out, [string[]]$Runs, [int]$Cap = 150, [switch]$Inner)
$here = $PSScriptRoot
$repo = (Resolve-Path "$here\..\..\..").Path
$profRoot = "$env:TEMP\k1756s1\prof"
if ($Inner) {
  foreach ($r in (Get-Content "$Out\runs.txt")) {
    $l, $th, $u = $r -split '\|', 3
    $pd = "$profRoot\$l"
    if (Test-Path $pd) { Remove-Item $pd -Recurse -Force }
    $t = Get-Date
    $o = node "$here\tl.mjs" $u $pd "$Out\$l.json" $th $Cap 2>&1 | Select-Object -Last 1
    '{0} {1:HH:mm:ss} {2:n0}s {3}' -f $l, $t, ((Get-Date) - $t).TotalSeconds, $o
  }
  return
}
New-Item -ItemType Directory $Out -Force | Out-Null
Set-Content "$Out\runs.txt" $Runs
& pwsh -NoProfile -File "$repo\scripts\perf_lock.ps1" -Owner "claude K1756 s1" -What "K1756 s1 load timelines" -Cmd "& '$here\tbl.ps1' -Inner -Out '$Out' -Cap $Cap" -MaxWaitMin 60
