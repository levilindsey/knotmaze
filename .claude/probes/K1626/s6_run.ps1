# K1626 s6: run s6_census.ts on each maze in parallel, one process per maze.
#   pwsh .claude/probes/K1626/s6_run.ps1 -Tag <outName> [-Root <src root>] [-Mazes A_3,A_4,A_6,L] [-S6 '<json>'] [-S6F '<json>']
# Logs and JSON land in .claude/probes/K1626/out/<Tag>/.
param(
  [Parameter(Mandatory)] [string]$Tag,
  [string]$Root = '.',
  [string[]]$Mazes = @('A_3', 'A_4', 'A_6', 'L'),
  [string]$S6 = '',
  [string]$S6F = '',
  [string]$Cap = '40',
  [string]$Cap2 = '20'
)
$wt = Resolve-Path (Join-Path $PSScriptRoot '..\..\..')
$out = Join-Path $wt ".claude\probes\K1626\out\$Tag"
New-Item -ItemType Directory -Force $out | Out-Null
$A = 'FGH1HtvQeDjm6e4BII'
$q = @{ L = '?3.FCBQ1H6L4-6NPbeg8HHN09w' }
foreach ($c in '3', '4', '5', '6', '7', '8', '9', 'a', 'b', 'c', 'd') { $q["A_$c"] = "?$c.$A"; $q["D_$c"] = "?$c" }
$env:VERB = '1'; $env:CAP = $Cap; $env:CAP2 = $Cap2
if ($S6) { $env:S6 = $S6 } else { Remove-Item Env:S6 -ErrorAction SilentlyContinue }
if ($S6F) { $env:S6F = $S6F } else { Remove-Item Env:S6F -ErrorAction SilentlyContinue }
$procs = foreach ($m in $Mazes) {
  Start-Process -FilePath node -WorkingDirectory $wt -NoNewWindow -PassThru `
    -RedirectStandardOutput (Join-Path $out "$m.log") -RedirectStandardError (Join-Path $out "$m.err") `
    -ArgumentList @('scripts/run_node.mjs', '.claude/probes/K1626/s6_census.ts', $out, $Root, "$m=$($q[$m])")
}
$procs | Wait-Process
foreach ($m in $Mazes) { Get-Content (Join-Path $out "$m.log") | Where-Object { $_ -match '^\S' } }
