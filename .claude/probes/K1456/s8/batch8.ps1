# K1456 S8: one run8.ps1 batch under the perf lock; output to <Out>\batch.log, then <Out>\done.
#   pwsh batch8.ps1 -Out <dir> -Runs <tag:kind:link,...> [-What <text>]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Runs, [string]$What = "cold/warm loads",
  [string]$M = "13a532c51", [string]$S = "3cd6cfe0f")
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here "..\..\..\..")).Path
New-Item -ItemType Directory -Force $Out | Out-Null
Remove-Item -LiteralPath (Join-Path $Out "done") -ErrorAction SilentlyContinue
$cmd = "& '$here\run8.ps1' -Root '$env:TEMP\k1456s8-b' -Port 5975 -Tags m=$M,s=$S -Runs $Runs -Out '$Out'"
& pwsh -NoProfile -File (Join-Path $repo "scripts\perf_lock.ps1") -Owner "claude K1456 s8" -What $What -Cmd $cmd *> (Join-Path $Out "batch.log")
"done $(Get-Date -Format HH:mm:ss)" | Out-File -Encoding ASCII (Join-Path $Out "done")
