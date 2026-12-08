# K1456 S1d step 2 (call through scripts/perf_lock.ps1): pt.mjs on A_4, both looks, master vs c2, capped.
#   & .\s1d_pt.ps1 -Out <dir> -Prof <profileDir> -Warm 1 -Reps 2 [-CapMin 24]
# pt.mjs flips the build order each round (r1 m c2, r2 c2 m, ...). Whole output in <Out>\pt.log.
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof, [int]$Warm = 1, [int]$Reps = 2, [int]$CapMin = 24,
  [string]$M = "http://localhost:5970/m", [string]$C = "http://localhost:5971/c2")
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$env:LINK = "A_4"; $env:LOOKS = "fill,border"; $env:REPS = "$Reps"; $env:WARM = "$Warm"; $env:N = "90"; $env:SIMT = "20"; $env:DSF = "2"
$log = Join-Path $Out "pt.log"
"$(Get-Date -Format HH:mm:ss) pt start (warm $Warm, reps $Reps)"
$p = Start-Process -FilePath node -ArgumentList @((Join-Path $here "pt.mjs"), $Out, $Prof, "m=$M", "c2=$C") -NoNewWindow -PassThru `
  -RedirectStandardOutput $log -RedirectStandardError "$log.err"
if (-not $p.WaitForExit($CapMin * 60000)) {
  "  KILLED at $CapMin min"
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
Get-Content $log -ErrorAction SilentlyContinue | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
"$(Get-Date -Format HH:mm:ss) pt done"
$global:LASTEXITCODE = 0
