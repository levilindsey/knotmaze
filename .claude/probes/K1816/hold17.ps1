# K1816 cold settle (2026-12-12 follow-up 2): run INSIDE scripts/perf_lock.ps1. Interleaved cold rounds with the phase
# timeline and machine load (cold16.ps1), then the full npm test on the worktree; a failing test file is rerun alone.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1816 agent" -What "..." -MaxWaitMin <n> -Cmd "& '<this file>' -Out <dir>"
param([Parameter(Mandatory)][string]$Out, [int]$Rounds = 4, [int]$Port = 5961,
  [string]$Map = "m=709270c8d,w=24f856fa8")
$wt = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
New-Item -ItemType Directory -Force $Out | Out-Null
"=== cold start $(Get-Date -Format HH:mm:ss)"
& (Join-Path $PSScriptRoot "cold16.ps1") -Out (Join-Path $Out "cold") -Map $Map -Rounds $Rounds -Port $Port
"=== npm test start $(Get-Date -Format HH:mm:ss)"
Push-Location $wt
try {
  npm.cmd test *> (Join-Path $Out "npm_test.txt")
  $code = $LASTEXITCODE
  "npm test exit $code ($(Get-Date -Format HH:mm:ss))"
  $txt = Get-Content (Join-Path $Out "npm_test.txt") -Raw
  ($txt -split "`n" | Select-String -Pattern 'Test Files|Tests\s+\d|FAIL ' | Select-Object -First 20) -join "`n"
  if ($code -ne 0) {
    $files = @([regex]::Matches($txt, '(?m)FAIL\s+(\S+\.test\.ts)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
    if ($files.Count -gt 0 -and $files.Count -le 4) {
      "=== rerun alone: $($files -join ' ')"
      npx.cmd vitest run @files *> (Join-Path $Out "npm_test_rerun.txt")
      "rerun exit $LASTEXITCODE"
      (Get-Content (Join-Path $Out "npm_test_rerun.txt") | Select-String -Pattern 'Test Files|Tests\s+\d|FAIL ' | Select-Object -First 10) -join "`n"
    }
  }
} finally { Pop-Location }
"=== hold end $(Get-Date -Format HH:mm:ss)"
