# K1680 s1: the channel's builds with N slices vs main's posted path (every table field, per-chain samples), A and L.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1680 s1" -What "chan exact" -Cmd "& '.claude\probes\K1680\exact_chan.ps1'"
param([string]$Base = "http://localhost:5853", [string]$Ns = "2,3,4,8", [string]$Cases = "A,L")
$here = $PSScriptRoot
$out = Join-Path $here "out\chan_exact"; New-Item -ItemType Directory -Force $out | Out-Null
$env:PROFILE = Join-Path $here "prof\warmx"
$links = @{ A = "4.FGH1HtvQeDjm6e4BII&xp=off"; L = "3.FCBQ1H6L4-6NPbeg8HHN09w" }
foreach ($c in $Cases -split ",") { foreach ($n in $Ns -split ",") {
  $log = Join-Path $out "${c}_$n.log"
  "$(Get-Date -Format HH:mm:ss) $c chanPool $n"
  node (Join-Path $here "chan_exact.mjs") $Base instant $links[$c] "{`"chanPool`":$n}" *> $log
  "  exit $LASTEXITCODE"; Get-Content $log | Select-String -Pattern '^(rest|drag|control|CHECK|default|during)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(330, $_.Line.Length)) }
} }
