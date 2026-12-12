# K1805 s2 (hold2.ps1): the cold table in one perf-lock hold. One build (the change), WebGL (the link) against WebGPU
# (the link + gfb=wgpu), and master (m, the link: the no-key bar against the change's gl), interleaved (the kind order
# rotates by round), each first visit on a fresh profile
# (k1805s2-prof-cold-<id>, deleted by name after): `launch` navigates right after Chrome starts, `open` after 6 s in
# the open browser (PRE=6000), and `open2` is that profile's second visit (a new Chrome on the same profile, PRE=6000).
# wgcold.mjs per load; the json per load in out\<Tag>\, one line per load in out\<Tag>\loads.txt; coldsum.mjs sums.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s2 agent' -What 'hold2: cold table' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'd461f5164', [int]$Port = 5986, [int]$Rounds = 5, [string]$Links = 'a4,dy', [string]$Tag = 'cold2', [int]$Cap = 60, [int]$BudgetMin = 22, [string]$Until = '', [switch]$SkipSuite)
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s2-b"
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (-not (Test-Path "$B\$Chg\index.html")) { Log "no build $B\$Chg"; exit 2 }
if ($Until -and ([datetime]$Until - (Get-Date)).TotalMinutes -lt 4) { Log "under 4 min to -Until $Until`: nothing run"; exit 0 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg", "m=$Base") -PassThru -WindowStyle Hidden
$t0 = Get-Date
if ($Until) { $BudgetMin = [Math]::Max(1, [Math]::Min($BudgetMin, ([datetime]$Until - $t0).TotalMinutes)) }
try {
  # The land-ready bar's suite and build on the worktree, first, unless hold1 ran them green (its log says so).
  $h1 = "$K\out\hold1.log"; $repo = (Resolve-Path "$K\..\..\..\..").Path
  $done = (Test-Path $h1) -and (Select-String $h1 -Pattern 'npm test exit 0' -Quiet) -and (Select-String $h1 -Pattern 'npm build exit 0' -Quiet)
  if ($SkipSuite) { Log "suite skipped (-SkipSuite: run before the hold)" }
  elseif (-not $done) {
    foreach ($st in @(@('test', "$K\out\npm_test.log"), @('build', "$K\out\npm_build.log"))) {
      $a = if ($st[0] -eq 'test') { @('test') } else { @('run', 'build') }
      $t1 = Get-Date
      $p = Start-Process -FilePath npm.cmd -ArgumentList $a -WorkingDirectory $repo -NoNewWindow -PassThru -RedirectStandardOutput $st[1] -RedirectStandardError "$($st[1]).err"
      if (-not $p.WaitForExit(6 * 60000)) {
        Log "npm $($st[0]) KILLED at 6 min"
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
      } else { Log "npm $($st[0]) exit $($p.ExitCode) in $([int]((Get-Date) - $t1).TotalSeconds) s" }
    }
  }
  Log "cold start chg $Chg rounds $Rounds links $Links"
  :outer for ($r = 1; $r -le $Rounds; $r++) {
    foreach ($l in ($Links -split ',')) {
      $kinds = @(@('gl', 'wg', 'm'), @('wg', 'm', 'gl'), @('m', 'gl', 'wg'))[($r - 1) % 3]
      foreach ($kd in $kinds) {
        if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
        $q = if ($kd -eq 'wg') { '&gfb=wgpu' } else { '' }
        $bt = if ($kd -eq 'm') { 'm' } else { 's' }; $url = "http://localhost:$Port/$bt/$($LQ[$l])$q"
        # master (the no-key bar) and the daily only right after launch; the open browser and the second visit only on
        # A_4 (the hold's 25-min limit: a cold WebGL load's first full picture takes about 20-24 s, K1456 s27).
        $vs = if ($kd -eq 'm' -or $l -eq 'dy') { @('launch') } else { @('launch', 'open') }
        foreach ($v in $vs) {
          $id = "${l}_${kd}_${v}_r$r"
          $prof = "$env:TEMP\k1805s2-prof-cold-$id"
          if ($v -eq 'open') { $env:PRE = '6000' } else { $env:PRE = $null }
          $line = node "$K\wgcold.mjs" $url $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
          Log "$id | $line"
          if ($v -eq 'open' -and $l -eq 'a4') {
            $line = node "$K\wgcold.mjs" $url $prof "$O\${l}_${kd}_open2_r$r.json" $Cap 2>&1 | Select-Object -Last 1
            Log "${l}_${kd}_open2_r$r | $line"
          }
          $env:PRE = $null
          if ($prof -like '*k1805s2-prof-cold-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
        }
      }
    }
  }
  # Tail: the pictures hold1 did not reach (L and the daily: m against s, the no-key bar, and s against swg; one
  # profile), only if 5+ min remain of 24.
  $left = [Math]::Min(24, $BudgetMin + 1) - ((Get-Date) - $t0).TotalMinutes
  if ($left -ge 5) {
    $env:LINKS = 'L,daily'; $env:PRELOAD = '0'; $profCap = "$env:TEMP\k1805s2-prof-cap2"
    Log "cap2 start ($([int]$left) min left)"
    $p = Start-Process -FilePath node -ArgumentList @("$K\capwg.mjs", "$K\out\cap2", $profCap, "m=http://localhost:$Port/m", "s=http://localhost:$Port/s","swg=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput "$K\out\cap2.log" -RedirectStandardError "$K\out\cap2.err"
    if (-not $p.WaitForExit([int](($left - 0.5) * 60000))) {
      Log "cap2 KILLED"
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
    $env:LINKS = $null; $env:PRELOAD = $null
    if ($profCap -like '*k1805s2-prof-cap2') { Remove-Item -LiteralPath $profCap -Recurse -Force -ErrorAction SilentlyContinue }
    Log "cap2 done"
  } else { Log "cap2 skipped ($([int]$left) min left)" }
} finally {
  $env:PRE = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "cold end"
}
exit 0
