# K1626 s6: switch-off experiments on the frozen (settled) state, one process per variant.
#   pwsh .claude/probes/K1626/s6_exp.ps1 -Tag <outName> -Maze A_3 -Variants @{ nojt='{"nojt":1}'; ... } [-Root <src root>]
# Each process settles plainly (CAP sim-s), sets globalThis.__K1626S6 = <json>, re-settles (CAP2) and
# measures both. Output: .claude/probes/K1626/out/<Tag>/<variant>/.
param(
  [Parameter(Mandatory)] [string]$Tag,
  [string]$Maze = 'A_3',
  [string]$Root = '.claude/probes/K1626/out/exp',
  [string[]]$Variants = @('nojt={"nojt":1}', 'nopc={"nopc":1}', 'nojc={"nojc":1}', 'nodz={"nodz":1}', 'nojn={"nojn":1}', 'jnwide={"jnwide":1}'),
  [string]$Cap = '40',
  [string]$Cap2 = '20'
)
$wt = Resolve-Path (Join-Path $PSScriptRoot '..\..\..')
$A = 'FGH1HtvQeDjm6e4BII'
$q = @{ L = '?3.FCBQ1H6L4-6NPbeg8HHN09w' }
foreach ($c in '1', '2', '3', '4', '5', '6', '7', '8', '9', 'a', 'b', 'c', 'd') { $q["A_$c"] = "?$c.$A"; $q["D_$c"] = "?$c" }
$env:VERB = '1'; $env:CAP = $Cap; $env:CAP2 = $Cap2
Remove-Item Env:S6 -ErrorAction SilentlyContinue
$procs = foreach ($v in $Variants) {
  $i = $v.IndexOf('='); $name = $v.Substring(0, $i); $json = $v.Substring($i + 1)
  $out = Join-Path $wt ".claude\probes\K1626\out\$Tag\$name"
  New-Item -ItemType Directory -Force $out | Out-Null
  $env:S6F = $json
  Start-Process -FilePath node -WorkingDirectory $wt -NoNewWindow -PassThru `
    -RedirectStandardOutput (Join-Path $out "$Maze.log") -RedirectStandardError (Join-Path $out "$Maze.err") `
    -ArgumentList @('scripts/run_node.mjs', '.claude/probes/K1626/s6_census.ts', $out, $Root, "$Maze=$($q[$Maze])")
}
$procs | Wait-Process
foreach ($v in $Variants) {
  $name = $v.Substring(0, $v.IndexOf('='))
  "== $name"
  Get-Content (Join-Path $wt ".claude\probes\K1626\out\$Tag\$name\$Maze.log") | Where-Object { $_ -match '^\S' }
}
