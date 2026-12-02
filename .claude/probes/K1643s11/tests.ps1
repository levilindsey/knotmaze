# K1643 s11: the brief's five test files (plus the golden byte_identity) under each probe scheme.
#   pwsh .claude/probes/K1643s11/tests.ps1 -Out <dir> -Schemes "list,k=1,m=0.25|grid,k=2"
param([string]$Out = '.claude/probes/K1643s11/out', [string]$Schemes) # "|"-separated
$files = 'test/quiescence.regression.test.ts', 'test/physics/sleep.regression.test.ts', 'test/physics/particle_system.test.ts',
  'test/physics/tug.test.ts', 'test/physics/maze_fabric.test.ts', 'test/physics/byte_identity.test.ts'
foreach ($s in $Schemes.Split('|')) {
  $env:K1643S11 = $s
  $tag = ($s -replace '[^a-z0-9]+', '_')
  $t = Get-Date
  npx vitest run @files --reporter=verbose *> "$Out/tests_$tag.txt"
  $code = $LASTEXITCODE
  $sec = [int]((Get-Date) - $t).TotalSeconds
  $fails = Select-String -Path "$Out/tests_$tag.txt" -Pattern '^\s*(×|✗|FAIL)\s' | ForEach-Object { $_.Line.Trim() }
  $sum = Select-String -Path "$Out/tests_$tag.txt" -Pattern '^\s+Tests\s' | ForEach-Object { $_.Line.Trim() }
  "=== $s exit $code ${sec}s $sum"
  $fails | Select-Object -Unique | ForEach-Object { "  $_" }
}
Remove-Item Env:K1643S11
