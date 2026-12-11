# K1745 b end checks, hold 2 (timings): npm test, npm run build (bundle size), byte_identity untouched, the drag
# (t71b.ps1, worker host, warm profile, ABBA rounds) and the cold table (cold_b.ps1, fresh profile per load).
# Call through perf_lock.ps1:  pwsh scripts/perf_lock.ps1 -Owner ... -What ... -Cmd "& '<this>'"
param([string]$Master = "e7d43c614", [string]$Change = "747a9fe52", [int]$DragRounds = 3, [int]$ColdRounds = 3,
  [switch]$NoTest)
$here = $PSScriptRoot
$W = (Resolve-Path (Join-Path $here "..\..\..\..")).Path
$R = Join-Path $env:TEMP "k1745b-bld"
$O = Join-Path $here "out\end"; New-Item -ItemType Directory -Force $O | Out-Null
# the timings wait for a running npm test / vite build of this worktree (test, typecheck or build node processes)
$t0 = Get-Date
while (((Get-Date) - $t0).TotalMinutes -lt 8 -and (Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'vitest|vite\.js"? build|tsc' -and $_.CommandLine -match 'k1745-b' })) { Start-Sleep 5 }
"$(Get-Date -Format HH:mm:ss) waited $([int]((Get-Date) - $t0).TotalSeconds)s for npm test / build"
Push-Location $W
try {
  "$(Get-Date -Format HH:mm:ss) HEAD $(git rev-parse --short=9 HEAD); byte_identity diff vs $Master lines: $((git diff $Master -- test/physics/byte_identity.test.ts | Measure-Object -Line).Lines)"
  if (-not $NoTest) {
    $t = Get-Date
    npm.cmd test *> (Join-Path $O "npm_test.log"); $ec = $LASTEXITCODE
    "$(Get-Date -Format HH:mm:ss) npm test exit $ec in $([int]((Get-Date) - $t).TotalSeconds)s :: " + ((Get-Content (Join-Path $O "npm_test.log") | Where-Object { $_ -match "Test Files|Tests  " }) -join " | ")
    "  byte_identity: " + ((Get-Content (Join-Path $O "npm_test.log") | Where-Object { $_ -match "byte_identity" } | Select-Object -First 2) -join " | ")
    $t = Get-Date
    npm.cmd run build *> (Join-Path $O "npm_build.log"); $ec = $LASTEXITCODE
    $js = (Get-ChildItem (Join-Path $W "dist\assets") -Filter *.js -Recurse | Measure-Object Length -Sum).Sum
    "$(Get-Date -Format HH:mm:ss) npm run build exit $ec in $([int]((Get-Date) - $t).TotalSeconds)s, dist js $js B"
  }
} finally { Pop-Location }
"$(Get-Date -Format HH:mm:ss) drag"
& (Join-Path $here "t71b.ps1") -Out (Join-Path $O "drag") -Port 5962 -Rounds $DragRounds -Warm -BSha $Change *> (Join-Path $O "drag.log")
"  exit $LASTEXITCODE"
node (Join-Path $here "..\..\K1771\sum71.mjs") (Join-Path $O "drag") *> (Join-Path $O "drag_sum.txt")
Get-Content (Join-Path $O "drag_sum.txt") | Select-Object -First 24 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(170, $_.Length)) }
"$(Get-Date -Format HH:mm:ss) cold"
& (Join-Path $here "cold_b.ps1") -Root $R -Tags "a=$Master", "s=$Change" -Port 5963 -Rounds $ColdRounds -Out (Join-Path $O "cold") *> (Join-Path $O "cold.log")
Get-Content (Join-Path $O "cold.log") | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
"$(Get-Date -Format HH:mm:ss) done"
exit 0
