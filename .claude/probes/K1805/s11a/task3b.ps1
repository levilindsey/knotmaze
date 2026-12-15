# K1805 s11a (task3b.ps1): task 3's drag pose and finished maze under gfb=auto, on one build ($env:TEMP\k1805s7-b\<Chg>),
# in one perf-lock hold:
#   1. cap11.mjs (gf_same's cap.mjs with an au tag) on A_4, D_1, L and the daily, rest and drag, tags gl,au, in one fresh
#      profile ($env:TEMP\k1805s11a-prof-cap, deleted by exact name after), then scripts/gf_same/cmp.mjs gl:au.
#   2. winpix11.mjs (K1650 s3's pinned win frames, confetti and banner in shot) on K1650's link with &gfb=gl, &gfb=auto
#      and &gfb=auto again (the control), then diff11.mjs RAW=1 per shot (pre, w1, w2, w5, w30): gl:au and au:au2.
# Out: out\<OutName>\ (cap\ and win\; untracked).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11a agent' -What 's11a task3b' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [int]$Port = 5995, [string]$OutName = 'task3b', [string]$Parts = 'cap,win')
$K = $PSScriptRoot; $O = "$K\out\$OutName"; New-Item -ItemType Directory "$O\cap", "$O\win" -Force | Out-Null
$repo = (Resolve-Path "$K\..\..\..\..").Path
$B = "$env:TEMP\k1805s7-b"
$log = "$O\task3b.log"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (-not (Test-Path "$B\$Chg\index.html")) { Log "no build $B\$Chg"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg") `
  -RedirectStandardOutput "$O\serve.out.txt" -RedirectStandardError "$O\serve.err.txt"
Start-Sleep -Seconds 1
$t0 = Get-Date
$prof = "$env:TEMP\k1805s11a-prof-cap"
try {
  if ($Parts -match 'cap') {
    if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
    Log "cap11 gl,au start"
    node "$K\cap11.mjs" "$O\cap" $prof "http://localhost:$Port/s" 'gl,au' *> "$O\cap\cap11.log"
    Log "cap11 exit $LASTEXITCODE"
    node "$repo\scripts\gf_same\cmp.mjs" "$O\cap" 'gl:au' *> "$O\cap\cmp.log"
    Log "cmp exit $LASTEXITCODE"
  }
  if ($Parts -match 'win') {
    $q = '1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off'
    foreach ($tg in @('gl', 'au', 'au2')) {
      $gfbKey = if ($tg -eq 'gl') { '&gfb=gl' } else { '&gfb=auto' } # not $k: it would overwrite $K (case-insensitive)
      Log "winpix11 $tg start"
      node "$K\winpix11.mjs" "http://localhost:$Port/s" "$q$gfbKey" "$O\win\wpix_$tg" 2>&1 | Select-Object -Last 3 | ForEach-Object { Log "  $_" }
      foreach ($s in @('pre', 'w1', 'w2', 'w5', 'w30')) {
        if (Test-Path "$O\win\wpix_${tg}_$s.png") { Copy-Item "$O\win\wpix_${tg}_$s.png" "$O\win\${s}_$tg.png" -Force }
      }
    }
    $env:RAW = '1'
    foreach ($pr in @('gl:au', 'au:au2')) {
      $env:A, $env:B = $pr -split ':'
      node "$K\diff11.mjs" "$O\win" pre w1 w2 w5 w30 2>&1 | ForEach-Object { Log "  $_" }
    }
  }
} finally {
  foreach ($v in 'RAW', 'A', 'B') { Remove-Item "Env:$v" -ErrorAction SilentlyContinue }
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
  Log "task3b end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
