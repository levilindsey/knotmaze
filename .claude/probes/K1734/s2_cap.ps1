# K1734 s2: cap.mjs over the stage's builds from one serve_multi.mjs port (call through scripts/perf_lock.ps1).
# Builds under -Root by commit: m = master 4256b444f, c = the change, o = stage 1's 18b1b4795, om = its master 4c9dfda17.
# A tag ending in _1p is that build on gf's one-program path (__knotGfOpts.halves = false).
#   & .\s2_cap.ps1 -Links A_4 -Tags m,c,c_1p,o,om [-Port 5980] [-CapMin 24]
param([string[]]$Links = @("A_4"), [string[]]$Tags = @("m", "c", "c_1p", "o", "om"), [int]$Port = 5980, [int]$CapMin = 24,
  [string]$Root = (Join-Path $env:TEMP "k1734s2b"), [string]$Out = (Join-Path $env:TEMP "k1734s2\cap"),
  [string]$Prof = (Join-Path $env:TEMP "k1734s2-prof"), [string]$Name = "cap")
$here = $PSScriptRoot
$Links = @($Links | ForEach-Object { $_ -split "," }); $Tags = @($Tags | ForEach-Object { $_ -split "," })
$B = @{ m = "4256b444f"; c = "136979da0"; o = "18b1b4795"; om = "4c9dfda17" }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
New-Item -ItemType Directory -Force $Out | Out-Null
$srv = Start-Process node -ArgumentList (@((Join-Path $here "..\K1456\s1\serve_multi.mjs"), "$Port", $Root) + ($B.Keys | ForEach-Object { "$_=$($B[$_])" })) -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $args2 = @((Join-Path $here "cap.mjs"), $Out, $Prof) + ($Tags | ForEach-Object { $b = ($_ -replace "_1p$", ""); "$_=http://localhost:$Port/$b" })
  $env:LINKS = $Links -join ","; $env:PRELOAD = "1"
  $log = Join-Path $Out "$Name.log"
  "$(Get-Date -Format HH:mm:ss) cap $($Links -join ",") $($Tags -join ",")"
  $p = Start-Process -FilePath node -ArgumentList $args2 -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "  KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^\[|pageerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(260, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
"$(Get-Date -Format HH:mm:ss) done"
exit 0
