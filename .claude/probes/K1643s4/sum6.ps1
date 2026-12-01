# K1643 s6: one line per drag run of a run.ps1 output folder (installs/s = gfRebuilds over the drag's wall time).
#   pwsh sum6.ps1 -Dir out\t6
param([Parameter(Mandatory)][string]$Dir)
$m = { param($x) if ($null -eq $x) { '-' } else { '{0:N2}' -f $x.mean } }
"{0,-5} {1,7} {2,7} {3,6} {4,7} {5,7} {6,7} {7,7} {8,7} {9,7}" -f 'run', 'inst/s', 'sub/s', 'busy', 'gw', 'main', 'tables', 'lat', 'chanGw', 'work'
foreach ($f in Get-ChildItem (Join-Path (Resolve-Path $Dir) '*.json') | Sort-Object Name) {
  $j = Get-Content $f.FullName -Raw | ConvertFrom-Json
  $d = $j.drag
  if ($null -eq $d) { continue }
  $g = $d.gf
  "{0,-5} {1,7:N1} {2,7:N1} {3,6:N1} {4,7} {5,7} {6,7} {7,7} {8,7} {9,7}" -f $f.BaseName, ($d.gfRebuilds / ($d.wallMs / 1000)),
    $d.substepsPerS, $d.cdp.mainBusyPct, (& $m $g.gwMs), (& $m $g.mainMs), (& $m $g.tablesMs), (& $m $g.latencyMs),
    (& $m $g.chanGwMs), (& $m $g.workMs)
}
