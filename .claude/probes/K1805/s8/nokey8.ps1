# K1805 s8 (nokey8.ps1): the no-key checks, in one perf-lock hold. (1) The cold first picture without the key, master
# (m) against the change (s), alternated (m s / s m by round), on A_4 and the daily, each load on a fresh profile
# (k1805s8-prof-nk-<id>, deleted by exact name after); fb8.mjs per load, one line each in out\<Tag>\loads.txt.
# (2) Then, when 5+ min of -HoldMin remain, s2's capwg.mjs pictures m against s on A_4 and the daily (one profile,
# k1805s8-prof-nkcap), compared after the hold with s2's cmpwg.mjs. Builds: $env:TEMP\k1805s8-b\<sha>\.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s8 agent' -What 'nokey8' -Cmd "& '<this>' -Chg <sha> -Base <sha>"
param([Parameter(Mandatory)][string]$Chg, [Parameter(Mandatory)][string]$Base, [int]$Port = 5984, [int]$Rounds = 5,
  [string]$Links = 'a4,dy', [string]$Tag = 'nk', [int]$Cap = 90, [int]$BudgetMin = 14, [int]$HoldMin = 24, [switch]$NoCap)
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s8-b"
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
foreach ($sha in @($Chg, $Base)) { if (-not (Test-Path "$B\$sha\index.html")) { Log "no build $B\$sha"; exit 2 } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg", "m=$Base") -PassThru -WindowStyle Hidden
$t0 = Get-Date
try {
  Log "nokey start chg $Chg base $Base rounds $Rounds links $Links"
  :outer for ($r = 1; $r -le $Rounds; $r++) {
    foreach ($l in ($Links -split ',')) {
      $order = if ($r % 2 -eq 1) { @('m', 's') } else { @('s', 'm') }
      foreach ($bt in $order) {
        if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
        $id = "${l}_${bt}_r$r"
        $prof = "$env:TEMP\k1805s8-prof-nk-$id"
        $line = node "$K\fb8.mjs" "http://localhost:$Port/$bt/$($LQ[$l])" $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
        Log "$id | $line"
        if ($prof -like '*\k1805s8-prof-nk-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
      }
    }
  }
  $left = $HoldMin - ((Get-Date) - $t0).TotalMinutes
  if (-not $NoCap -and $left -ge 5) {
    $env:LINKS = 'A_4,daily'; $profCap = "$env:TEMP\k1805s8-prof-nkcap"
    Log "cap start ($([int]$left) min left)"
    $p = Start-Process -FilePath node -ArgumentList @("$K\..\s2\capwg.mjs", "$K\out\${Tag}cap", $profCap, "m=http://localhost:$Port/m", "s=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput "$K\out\${Tag}cap.log" -RedirectStandardError "$K\out\${Tag}cap.err"
    if (-not $p.WaitForExit([int](($left - 0.5) * 60000))) {
      Log "cap KILLED"
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
    $env:LINKS = $null
    if ($profCap -like '*\k1805s8-prof-nkcap') { Remove-Item -LiteralPath $profCap -Recurse -Force -ErrorAction SilentlyContinue }
    Log "cap done"
  } else { Log "cap skipped ($([int]$left) min left)" }
} finally {
  $env:LINKS = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "nokey end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
