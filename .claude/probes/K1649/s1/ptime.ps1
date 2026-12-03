# K1649 s1: L at rest, master and branch interleaved (m b m b ...), through K1643s12's k1643s12.mjs (phases load,
# settle, rest; its rest window logs fps, GPU ms a second, asleep and gf's passes). One warm profile for both builds
# (the region redraw changes no shader source). Call it under scripts/perf_lock.ps1; read with K1643s12's sum12.mjs.
#   & .\ptime.ps1 [-Rounds 2] [-Out <dir>] [-Query <link>]
param([int]$Rounds = 2, [string]$Out = "", [string]$Query = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none",
  [string]$M = "http://localhost:5860", [string]$B = "http://localhost:5861", [int]$CapMin = 6)
$here = $PSScriptRoot
$tool = Join-Path $here "..\..\K1643s12\k1643s12.mjs"
if (-not $Out) { $Out = Join-Path $here "out\time" }
New-Item -ItemType Directory -Force $Out | Out-Null
$env:PROFILE = Join-Path $env:TEMP "k1649s1-prof-exact"
$env:PHASES = "load,settle,rest"; $env:SETTLE_S = "60"; $env:REST_S = "10"
for ($k = 1; $k -le $Rounds; $k++) {
  foreach ($run in @(@{ n = "m$k"; base = $M }, @{ n = "b$k"; base = $B })) {
    $json = Join-Path $Out "$($run.n).json"; $log = Join-Path $Out "$($run.n).log"
    "$(Get-Date -Format HH:mm:ss) RUN $($run.n) $($run.base)"
    $p = Start-Process -FilePath node -ArgumentList @($tool, $run.base, $Query, $json) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    if (-not $p.WaitForExit($CapMin * 60000)) {
      "  KILLED at $CapMin min"
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
    Get-Content $log | Select-String -Pattern '^\S+s (load|settle|rest|DONE)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(300, $_.Line.Length)) }
    Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR $_" }
  }
}
Remove-Item Env:PROFILE, Env:PHASES, Env:SETTLE_S, Env:REST_S -ErrorAction SilentlyContinue
"$(Get-Date -Format HH:mm:ss) done"
