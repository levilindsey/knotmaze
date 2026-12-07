# K1139 light-on: every GPU capture of the stage in one perf-lock hold (call it through scripts/perf_lock.ps1).
# Stills (branch vs master, no move), rt.mjs (fade + crest, branch, both renderers), the strips (fork3, x4 x
# today, gf x master, branch), then K1649 s1's rest timing loop on A_4 gf (master, branch). Each step is capped.
#   & .\run_all.ps1 [-M http://localhost:5931] [-B http://localhost:5930] [-Steps stills,rt,strips,perf] [-Stands fork3,x4,x4flip]
# x4flip (stage 2): from node_378, its lowest-id choice, a move that flips side branches (XF rows; flipscan.mjs).
param([string]$M = "http://localhost:5931", [string]$B = "http://localhost:5930", [string]$Steps = "stills,rt,strips,perf", [int]$PerfRounds = 1, [string]$Stands = "fork3,x4,x4flip")
$here = $PSScriptRoot
$out = Join-Path $here "out"
New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP "k1139lo-prof"
function Run-Capped([string]$name, [string[]]$argv, [int]$capMin) {
  $log = Join-Path $out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList $argv -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Select-Object -Last 8 | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(300, $_.Length)) }
}
$S = @(($Steps -join ",") -split '[,\s]+' | Where-Object { $_ })
"steps: $($S -join ' ')"
$env:PD_PROFILE = $prof
if ($S -contains "stills") {
  New-Item -ItemType Directory -Force (Join-Path $out "stills") | Out-Null
  Run-Capped "stills" @((Join-Path $here "stills.mjs"), (Join-Path $out "stills"), $prof, "m=$M", "b=$B") 14
}
if ($S -contains "rt") {
  foreach ($rp in @("today", "gf")) { Run-Capped "rt_$rp" @((Join-Path $here "rt.mjs"), (Join-Path $out "rt_$rp.json"), $B, $rp, "5") 7 }
}
if ($S -contains "strips") {
  foreach ($stand in @(($Stands -split '[,\s]+' | Where-Object { $_ }))) { foreach ($rp in @("today", "gf")) { foreach ($t in @(@("m", $M), @("b", $B))) {
    Run-Capped "strips_${stand}_${rp}_$($t[0])" @((Join-Path $here "strips.mjs"), (Join-Path $out "strips"), $t[1], $rp, $stand, $t[0]) 4
  } } }
}
Remove-Item Env:PD_PROFILE -ErrorAction SilentlyContinue
if ($S -contains "perf") {
  # K1649 s1's ptime.ps1 loop, with this stage's profile and A_4 under gf.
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
