# K1805 s2 (hold1.ps1): one perf-lock hold: build the change, then on one serve_multi port (m = master, s = the change)
# capwg.mjs at rest on A_4, D_1, L and the daily with tags m (master), s (the change, no key) and swg (the change with
# gfb=wgpu) in one browser and one profile, then wgframes.mjs (rest and drag frames, WebGL against WebGPU on the change).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s2 agent' -What 'hold1: build, capwg, frames' -Cmd "& '<this>' -Chg <sha>"
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'd461f5164', [int]$Port = 5985, [string]$Links = 'A_4,D_1,L,daily', [int]$Rounds = 3)
$K = $PSScriptRoot; $O = "$K\out"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$K\..\..\..\..").Path
$B = "$env:TEMP\k1805s2-b"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append "$O\hold1.log" }
$h0 = Get-Date
Log "hold1 start chg $Chg base $Base"
if (-not (Test-Path "$B\$Chg\index.html")) {
  pwsh -NoProfile -File "$repo\scripts\preview.ps1" -Ref $Chg -Root $B -BuildOnly *> "$O\build_$Chg.log"
  Log "built $Chg exit $LASTEXITCODE"
}
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "m=$Base", "s=$Chg") -PassThru -WindowStyle Hidden
$profCap = "$env:TEMP\k1805s2-prof-cap1"; $profFr = "$env:TEMP\k1805s2-prof-fr1"
try {
  Start-Sleep 2
  foreach ($t in 'm', 's') {
    $html = (Invoke-WebRequest "http://localhost:$Port/$t/" -UseBasicParsing).Content
    $js = [regex]::Matches($html, 'assets/[^"]+\.js') | ForEach-Object { $_.Value } | Select-Object -First 1
    $body = (Invoke-WebRequest "http://localhost:$Port/$t/$js" -UseBasicParsing).Content
    $want = if ($t -eq 'm') { $Base } else { $Chg }
    Log "$t stamp has $($want.Substring(0, 7)): $($body.Contains($want.Substring(0, 7)))"
  }
  $env:LINKS = $Links; $env:PRELOAD = '1'
  $p = Start-Process -FilePath node -ArgumentList @("$K\capwg.mjs", "$O\cap1", $profCap, "m=http://localhost:$Port/m", "s=http://localhost:$Port/s", "swg=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput "$O\cap1.log" -RedirectStandardError "$O\cap1.err"
  if (-not $p.WaitForExit(14 * 60000)) {
    Log "capwg KILLED at 14 min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Log "capwg done"
  $env:LINKS = $null; $env:PRELOAD = $null
  $p = Start-Process -FilePath node -ArgumentList @("$K\wgframes.mjs", "http://localhost:$Port/s", $profFr, "$O\frames1.json", "$Rounds") -NoNewWindow -PassThru -RedirectStandardOutput "$O\frames1.log" -RedirectStandardError "$O\frames1.err"
  if (-not $p.WaitForExit(7 * 60000)) {
    Log "wgframes KILLED at 7 min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Log "frames done"
  # The land-ready bar's suite and build, on the worktree (the change's code), inside the hold: the machine stays quiet for
  # the other agents' timings. Skipped past 18 min into the hold (the 25-min hold limit).
  if (((Get-Date) - $h0).TotalMinutes -lt 18) {
    foreach ($s in @(@('test', "$O\npm_test.log"), @('build', "$O\npm_build.log"))) {
      $a = if ($s[0] -eq 'test') { @('test') } else { @('run', 'build') }
      $t1 = Get-Date
      $p = Start-Process -FilePath npm.cmd -ArgumentList $a -WorkingDirectory $repo -NoNewWindow -PassThru -RedirectStandardOutput $s[1] -RedirectStandardError "$($s[1]).err"
      if (-not $p.WaitForExit(5 * 60000)) {
        Log "npm $($s[0]) KILLED at 5 min"
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
      } else { Log "npm $($s[0]) exit $($p.ExitCode) in $([int]((Get-Date) - $t1).TotalSeconds) s" }
    }
  } else { Log "npm test/build skipped: hold at $([int]((Get-Date) - $h0).TotalMinutes) min" }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  foreach ($pp in $profCap, $profFr) { if ($pp -like '*k1805s2-prof-*') { Remove-Item -LiteralPath $pp -Recurse -Force -ErrorAction SilentlyContinue } }
  Log "hold1 end"
}
exit 0
