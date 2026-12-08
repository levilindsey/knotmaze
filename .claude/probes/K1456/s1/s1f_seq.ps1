# K1456 S1f: s1f_run.ps1 runs, one perf-lock hold each. Each run is "<tag>|<base url>|<rep>[|<chrome arg>]".
#   & .\s1f_seq.ps1 -Runs 'm|http://localhost:5970/m|1','c2|http://localhost:5971/c2|1'
param([Parameter(Mandatory)][string[]]$Runs, [int]$N = 3)
$repo = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
foreach ($r in $Runs) {
  $parts = $r.Split("|")
  $tag = $parts[0]; $base = $parts[1]; $rep = $parts[2]; $extra = if ($parts.Count -gt 3) { $parts[3] } else { "" }
  $cmd = "& '$(Join-Path $PSScriptRoot 's1f_run.ps1')' -Tag $tag -Base '$base' -Rep $rep -N $N" + $(if ($extra) { " -Extra '$extra'" } else { "" })
  & pwsh -NoProfile -File (Join-Path $repo "scripts\perf_lock.ps1") -Owner "claude K1456 S1f" -What "visits $tag r$rep" -Cmd $cmd
}
$global:LASTEXITCODE = 0
