# K1139 flip gap: the step-3 GPU captures (call it through scripts/perf_lock.ps1; keep one call's -Steps under 25 min).
#   & .\run_flip.ps1 [-M http://localhost:5966] [-B http://localhost:5967] [-Steps flip,stills,rt,strips,perf]
# flip: strips60.mjs x4flip (60 ms steps) today + gf, master + branch. stills/rt/strips/perf: lighton's tools
# (stills.mjs no move, rt.mjs fade + crest on both builds, strips.mjs fork3 + x4, K1649 s1's rest timing on A_4 gf).
# Outputs in .\out (untracked).
param([string]$M = "http://localhost:5966", [string]$B = "http://localhost:5967", [string]$Steps = "flip,stills,rt", [int]$PerfRounds = 1)
$here = $PSScriptRoot
$lo = Join-Path $here "..\lighton"
$out = Join-Path $here "out"
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP "k1139flip-prof"
function Run-Capped([string]$name, [string[]]$argv, [int]$capMin) {
  $log = Join-Path $out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList $argv -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Select-Object -Last 4 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
}
$S = @(($Steps -join ",") -split '[,\s]+' | Where-Object { $_ })
"steps: $($S -join ' ')"
$env:PD_PROFILE = $prof
if ($S -contains "flip") {
  foreach ($rp in @("today", "gf")) { foreach ($t in @(@("m", $M), @("b", $B))) {
    Run-Capped "s60_x4flip_${rp}_$($t[0])" @((Join-Path $here "strips60.mjs"), (Join-Path $out "s60"), $t[1], $rp, "x4flip", $t[0]) 6
  } }
}
if ($S -contains "stills") {
  New-Item -ItemType Directory -Force (Join-Path $out "stills") | Out-Null
  Run-Capped "stills" @((Join-Path $lo "stills.mjs"), (Join-Path $out "stills"), $prof, "m=$M", "b=$B") 12
}
if ($S -contains "rt") {
  foreach ($rp in @("today", "gf")) { foreach ($t in @(@("m", $M), @("b", $B))) {
    Run-Capped "rt_${rp}_$($t[0])" @((Join-Path $lo "rt.mjs"), (Join-Path $out "rt_${rp}_$($t[0]).json"), $t[1], $rp, "5") 6
  } }
}
if ($S -contains "strips") {
  foreach ($stand in @("fork3", "x4")) { foreach ($rp in @("today", "gf")) { foreach ($t in @(@("m", $M), @("b", $B))) {
    Run-Capped "strips_${stand}_${rp}_$($t[0])" @((Join-Path $lo "strips.mjs"), (Join-Path $out "strips"), $t[1], $rp, $stand, $t[0]) 4
  } } }
}
Remove-Item Env:PD_PROFILE -ErrorAction SilentlyContinue
if ($S -contains "perf") {
  $tool = Join-Path $here "..\..\K1643s12\k1643s12.mjs"
  $po = Join-Path $out "perf"; New-Item -ItemType Directory -Force $po | Out-Null
  $env:PROFILE = $prof; $env:PHASES = "load,settle,rest"; $env:SETTLE_S = "60"; $env:REST_S = "10"
  $q = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&rp=gf&gfh=1&snd=none"
  for ($k = 1; $k -le $PerfRounds; $k++) {
    foreach ($run in @(@{ n = "m$k"; base = $M }, @{ n = "b$k"; base = $B })) {
      $json = Join-Path $po "$($run.n).json"; $log = Join-Path $po "$($run.n).log"
      "$(Get-Date -Format HH:mm:ss) PERF $($run.n) $($run.base)"
      $p = Start-Process -FilePath node -ArgumentList @($tool, $run.base, $q, $json) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
      if (-not $p.WaitForExit(6 * 60000)) {
        "  KILLED at 6 min"
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
      }
      Get-Content $log | Select-String -Pattern '^\S+s (load|settle|rest|DONE)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(300, $_.Line.Length)) }
    }
  }
  Remove-Item Env:PROFILE, Env:PHASES, Env:SETTLE_S, Env:REST_S -ErrorAction SilentlyContinue
}
"$(Get-Date -Format HH:mm:ss) done"
exit 0
