# K1424 s7: the timed checks in one perf-lock hold (call inside scripts/perf_lock.ps1 -Cmd):
#   gf pass time on A_4 (time_ab.ps1, master 5995 vs new 5999, moves 0 and 8), offline FXC of pass B
#   (out/cmp/<m|new>/look_b, lookrev_b .frag.hlsl, from K1456 s14's dump14.ts + s7's hlsl.mjs), then npm test.
#   pwsh hold7.ps1 [-Skip time,fxc,test]
param([string]$Skip = '')
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
$o = Join-Path $here 'out'
if ($Skip -notmatch 'time') { & (Join-Path $here time_ab.ps1) -Pairs '5995=m,5999=new' -Rounds 2 -Sec 8 -Tag t7 -Moves 0, 8 *> (Join-Path $o time7.log) }
if ($Skip -notmatch 'fxc') {
  $c = Join-Path $o cmp
  $L = @("$c\m\look_b.frag.hlsl", "$c\new\look_b.frag.hlsl", "$c\m\lookrev_b.frag.hlsl", "$c\new\lookrev_b.frag.hlsl", "$c\new\look_b.frag.hlsl", "$c\m\look_b.frag.hlsl") -join ','
  & (Join-Path $wt '.claude\probes\K1456\s14\b14.ps1') -Log (Join-Path $c fxc7.jsonl) -List $L *> (Join-Path $c fxc7.log)
}
if ($Skip -notmatch 'test') {
  Push-Location $wt
  npm test *> (Join-Path $o npm_test.log)
  "npm test exit $LASTEXITCODE" | Out-File -Append (Join-Path $o npm_test.log)
  Pop-Location
}
"hold7 done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
