# K1673 s1: one perf-lock session: exactness (A, L, D) on one throwaway profile, then gf pass ms on A (m b b m) on
# that profile, then npm test and npm run build in this worktree. Servers: master build on 5850, branch on 5851.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1673 s1" -What "exactness A L D, pass ms, tests" -Cmd "& '.claude\probes\K1673\run2.ps1'"
param([switch]$NoExact, [switch]$NoPerf, [switch]$NoTests, [string]$ProfIn = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$repo = Resolve-Path (Join-Path $here "..\..\..")
$prof = if ($ProfIn) { $ProfIn } else { Join-Path $env:TEMP ("k1673-run2-prof-" + (Get-Date -Format HHmmss)) }
"profile $prof"
if (-not $NoExact) { & (Join-Path $here "exact.ps1") -Prof $prof }
if (-not $NoPerf) {
  $bf = Join-Path $here "out\perfA_run.txt"
  (Get-Content (Join-Path $here "perfA.txt")) -replace "__PROF__", $prof | Set-Content $bf
  & (Join-Path $here "..\K1650\perf.ps1") -Batch $bf -Out (Join-Path $here "out\perf")
}
if (-not $NoTests) {
  Push-Location $repo
  "== npm test $(Get-Date -Format HH:mm:ss)"
  npm.cmd test 2>&1 | Select-Object -Last 8
  "npm test exit $LASTEXITCODE"
  "== npm run build $(Get-Date -Format HH:mm:ss)"
  npm.cmd run build 2>&1 | Select-Object -Last 5
  "npm run build exit $LASTEXITCODE"
  Pop-Location
}
"run2 done $(Get-Date -Format HH:mm:ss)"
exit 0
