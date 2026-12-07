# K1713 s1: the A_4 gf pass-time A/B (master preview on 5961 vs this branch's preview on 5962, alternating), then
# npm test, npm run build and the rebuildFillets probe on both. Run it under the perf lock:
#   pwsh scripts\perf_lock.ps1 -Owner 'claude K1713 s1' -What 'K1713 A_4 timing A/B, test, build' -Cmd "& '<this file>'"
$here = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $here '..\..\..')).Path
$o = Join-Path $here 'out'
$log = Join-Path $here 'ab.log'
"start $(Get-Date -Format HH:mm:ss)" | Out-File $log -Encoding ascii
$i = 0
foreach ($p in 5961, 5962, 5961, 5962) {
  & (Join-Path $here 'cap.ps1') -Port $p -Tag "t$i" -Mazes 'A_4' -HashFrom 'm0' -PinFrom 'm0' -Patch '' -Extra '' *> (Join-Path $o "run_ab_t$i.log")
  "cap t$i port $p done $(Get-Date -Format HH:mm:ss)" | Out-File $log -Append -Encoding ascii
  $i++
}
Set-Location $repo
npm test *> (Join-Path $here 'test_full.log')
"npm test exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" | Out-File $log -Append -Encoding ascii
npm run build *> (Join-Path $here 'build2.log')
"build exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" | Out-File $log -Append -Encoding ascii
$env:WAITMS = '240000'
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=border&rp=gf'
foreach ($pp in @(@(5961, 'm0'), @(5962, 'k1'))) {
  node (Join-Path $here 'q.mjs') $pp[0] $q ('@' + (Join-Path $here 'rbf_expr.js')) *> (Join-Path $here "rbf_$($pp[1]).log")
  "rbf $($pp[1]) exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" | Out-File $log -Append -Encoding ascii
}
exit 0
