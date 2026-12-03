# K1680 s1: the channel at the new default (no chanPool override) vs main's posted path, A and L.
$here = $PSScriptRoot
$out = Join-Path $here "out\chan_exact"; New-Item -ItemType Directory -Force $out | Out-Null
$env:PROFILE = Join-Path $here "prof\warmx"
$links = @{ A = "4.FGH1HtvQeDjm6e4BII&xp=off"; L = "3.FCBQ1H6L4-6NPbeg8HHN09w" }
foreach ($c in "A", "L") {
  $log = Join-Path $out "${c}_default.log"
  "$(Get-Date -Format HH:mm:ss) $c default"
  node (Join-Path $here "chan_exact.mjs") "http://localhost:5853" instant $links[$c] "{}" *> $log
  "  exit $LASTEXITCODE"; Get-Content $log | Select-String -Pattern '^(rest|drag|control|CHECK|default|during)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(330, $_.Line.Length)) }
}
