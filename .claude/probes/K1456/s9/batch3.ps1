# K1456 S9 batch 3 (call through scripts/perf_lock.ps1): K1734's traveled-path stills (cap9.ps1), then npm test and
# npm run build in the worktree (outputs in out/test.log, out/build.log).
param([Parameter(Mandatory)][string]$Root, [string]$S = "9fb51566f", [string]$M = "265c12f03", [string]$Parts = "cap,test")
$here = $PSScriptRoot
$wt = Resolve-Path (Join-Path $here "..\..\..\..")
$want = @($Parts -split ",")
if ($want -contains "cap") {
  "$(Get-Date -Format HH:mm:ss) cap9 start"
  & (Join-Path $here "cap9.ps1") -Root $Root -M $M -S $S -Port 5982
  "$(Get-Date -Format HH:mm:ss) cap9 end"
}
if ($want -contains "test") {
  Push-Location $wt
  try {
    $t0 = Get-Date; npm.cmd test *> (Join-Path $here "out\test.log"); "npm test exit $LASTEXITCODE in $([int]((Get-Date) - $t0).TotalSeconds) s"
    $t0 = Get-Date; npm.cmd run build *> (Join-Path $here "out\build.log"); "npm run build exit $LASTEXITCODE in $([int]((Get-Date) - $t0).TotalSeconds) s"
  } finally { Pop-Location }
}
exit 0
