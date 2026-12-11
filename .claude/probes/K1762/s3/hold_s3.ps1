# K1762 s3: the checks that need the perf lock, one hold each (each under 20 min).
#   Hold A: gf pass time at rest and mid-drag on A_4, master m (51ebba995) against the branch b (its default, sharp):
#           K1456 S10's drag10.ps1, 3 rounds, one kept profile, port 5937 -> out\drag.log, out\drag\*.json
#   Hold B: npm test, then npm run build, in this worktree -> out\test.log, out\build.log
#   pwsh hold_s3.ps1 -Hold A|B|AB [-MaxWait <min>] [-Tags m=51ebba995,b=e6b72c18f]
param([string]$Hold = 'AB', [int]$MaxWait = 60, [string]$Tags = 'm=51ebba995,b=e6b72c18f')
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$out = Join-Path $here 'out'
New-Item -ItemType Directory $out -Force | Out-Null
$lock = Join-Path $wt 'scripts\perf_lock.ps1'
$k56 = Join-Path $wt '.claude\probes\K1456'
if ($Hold -match 'A') {
  $cmdA = @"
`$t0 = Get-Date
& '$k56\s10\drag10.ps1' -Root '$env:TEMP\k1762s3-prev' -Tags '$Tags' -Out '$out\drag' -Port 5937 -Rounds 3 -Prof '$env:TEMP\k1762s3-prof-drag' *> '$out\drag.log'
"drag done at `$([int]((Get-Date) - `$t0).TotalMinutes) min" | Out-File -Append '$out\drag.log'
"@
  & pwsh $lock -Owner 'claude K1762 s3' -What 'gf rest+drag A_4 master vs tightCorners default' -MaxWaitMin $MaxWait -Cmd $cmdA *> (Join-Path $out 'lockA.log')
  "lock A exit $LASTEXITCODE" | Out-File -Append (Join-Path $out 'lockA.log')
}
if ($Hold -match 'B') {
  $cmdB = @"
Push-Location '$wt'
npm test *> '$out\test.log'; "npm test exit `$LASTEXITCODE" | Out-File -Append '$out\test.log'
npm run build *> '$out\build.log'; "npm run build exit `$LASTEXITCODE" | Out-File -Append '$out\build.log'
Pop-Location
"@
  & pwsh $lock -Owner 'claude K1762 s3' -What 'npm test + build of the tightCorners branch' -MaxWaitMin $MaxWait -Cmd $cmdB *> (Join-Path $out 'lockB.log')
  "lock B exit $LASTEXITCODE" | Out-File -Append (Join-Path $out 'lockB.log')
}
