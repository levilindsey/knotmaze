# K1745 a, hold B (call through scripts/perf_lock.ps1): the change build only. One long frame capture of a cold A_4
# load (run_a.ps1 s:fl:a4), then faults_a.mjs (every gfx= fault, a context loss and restore) and shots_a.mjs (the
# daily, an ordinary maze, knot mode, explore, fire, minotaur) on one profile, warmed by faults_a's first case.
#   & .\batch_b.ps1 -Root <buildsRoot> -Sha <change sha> [-Port 5982]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$Sha, [int]$Port = 5982)
$here = $PSScriptRoot
$out = Join-Path $here "out"
"$(Get-Date -Format HH:mm:ss) fl"
& (Join-Path $here "run_a.ps1") -Root $Root -Port ($Port + 1) -Tags "s=$Sha" -Runs "s:fl:a4" -Out (Join-Path $out "fl") -Cap 240
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\..\K1456\s1\serve_multi.mjs"), "$Port", $Root, "s=$Sha") -PassThru -WindowStyle Hidden
$prof = Join-Path $env:TEMP "k1745a-prof-faults-$(Get-Date -Format HHmmss)"
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  "$(Get-Date -Format HH:mm:ss) faults"
  node (Join-Path $here "faults_a.mjs") (Join-Path $out "faults") $prof "http://localhost:$Port/s" *> (Join-Path $out "faults.txt")
  "$(Get-Date -Format HH:mm:ss) shots"
  $env:SETTLE_MS = "15000"
  node (Join-Path $here "shots_a.mjs") (Join-Path $out "shots") $prof "http://localhost:$Port/s" "daily=" `
    "maze=?4.FGH1HtvQeDjm6e4BII&snd=none" "knot=?7&mf=0&snd=none" "explore=?4&xp=threads&am=instant&snd=none" `
    "fire=?4&fi=fuse&am=instant&snd=none" "mino=?4&mt=hunter&am=instant&snd=none" *> (Join-Path $out "shots.txt")
  $env:SETTLE_MS = $null
  "$(Get-Date -Format HH:mm:ss) done"
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
}
exit 0
