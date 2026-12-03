# K1649 s2: D at rest, master and branch interleaved (m1 b1 m2 b2 ...), plus D at fw=0 on the branch (f1), through
# K1643s12's k1643s12.mjs (phases load, settle, rest). One profile for both builds, warmed by the exactness batch.
# Call it under scripts/perf_lock.ps1; read with K1643s12's sum12.mjs.
#   & .\ptime.ps1 [-Rounds 2] [-Out <dir>] [-Query <link>] [-Fw0]
param([int]$Rounds = 2, [string]$Out = "", [string]$Query = "196lh5l&rp=gf&gfh=1&snd=none",
  [string]$M = "http://localhost:5865", [string]$B = "http://localhost:5866", [int]$CapMin = 6, [switch]$NoFw0)
$here = $PSScriptRoot
$tool = Join-Path $here "..\..\K1643s12\k1643s12.mjs"
if (-not $Out) { $Out = Join-Path $here "out\time" }
New-Item -ItemType Directory -Force $Out | Out-Null
$env:PROFILE = Join-Path $env:TEMP "k1649s2-prof-flow"
$env:PHASES = "load,settle,rest"; $env:SETTLE_S = "60"; $env:REST_S = "10"; $env:WATCHDOG = "0"
$runs = @()
for ($k = 1; $k -le $Rounds; $k++) { $runs += @{ n = "m$k"; base = $M; q = $Query }; $runs += @{ n = "b$k"; base = $B; q = $Query } }
if (-not $NoFw0) { $runs += @{ n = "f1"; base = $B; q = "$Query&fw=0" } }
foreach ($run in $runs) {
  $json = Join-Path $Out "$($run.n).json"; $log = Join-Path $Out "$($run.n).log"
  "$(Get-Date -Format HH:mm:ss) RUN $($run.n) $($run.base) $($run.q)"
  $p = Start-Process -FilePath node -ArgumentList @($tool, $run.base, "`"$($run.q)`"", $json) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "  KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log | Select-String -Pattern '^\S+s (load|settle|rest|DONE)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(300, $_.Line.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR $_" }
}
Remove-Item Env:PROFILE, Env:PHASES, Env:SETTLE_S, Env:REST_S, Env:WATCHDOG -ErrorAction SilentlyContinue
"$(Get-Date -Format HH:mm:ss) done"
