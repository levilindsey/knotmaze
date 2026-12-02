# K1650 s2: the win A/B (win_ab1.txt then win_ab2.txt, each under its own perf lock), the loop check on A, then winsum.
$dir = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $dir "..\..\..")).Path
foreach ($b in "win_ab1.txt", "win_ab2.txt") {
  & pwsh -NoProfile -File (Join-Path $wt "scripts\perf_lock.ps1") -Owner "claude K1650 s2" -What "win frame A/B $b" -Cmd "& '$(Join-Path $dir 'batch.ps1')' -Batch '$(Join-Path $dir $b)'"
}
$qa = "?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none&fw=0"
& pwsh -NoProfile -File (Join-Path $wt "scripts\perf_lock.ps1") -Owner "claude K1650 s2" -What "loop flags on A asleep" -Cmd "& node '$(Join-Path $dir 'pix.mjs')' 'http://[::1]:5852' '?1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off' '$(Join-Path $dir 'out\pix\m2')'; & node '$(Join-Path $dir 'loopwhy.mjs')' 'http://[::1]:5852' '$qa' '$(Join-Path $dir 'out\loop_A_sleep.json')'"
& node (Join-Path $dir "winsum.mjs") (Get-ChildItem (Join-Path $dir "out\[wb][DT]*_*.json")).FullName
