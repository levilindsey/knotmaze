# K1456 S10 check 9: A_4 under gf off Direct3D (Chrome --use-angle=gl), master (m), master again (m2, the control) and
# the change (s), one fresh profile, stills_gl.mjs (PRELOAD=1, SIMT 20, DSF 2, fill look). Prints the PAIR lines (px
# against m) and each load's GL10 line: the renderer, the RGBA32UI targets allocated, the uint clears (clrF > 0 = the
# split ran). Call through scripts/perf_lock.ps1.
#   & .\gl10.ps1 -Root <builds> -M <master dir> -S <change dir> [-Port 5979] [-Angle gl] [-CapMin 15]
param([Parameter(Mandatory)][string]$Root, [Parameter(Mandatory)][string]$M, [Parameter(Mandatory)][string]$S,
  [int]$Port = 5979, [string]$Angle = "gl", [int]$CapMin = 15)
$here = $PSScriptRoot
$out = Join-Path $here "out\gl"; New-Item -ItemType Directory -Force $out | Out-Null
$prof = Join-Path $env:TEMP "k1456s10-prof-gl-$(Get-Date -Format HHmmss)"
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @((Join-Path $here "..\s1\serve_multi.mjs"), "$Port", $Root, "m=$M", "m2=$M", "s=$S") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $env:ANGLE = $Angle; $env:LINKS = "A_4"; $env:TLK = "fill"; $env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"; $env:PRELOAD = "1"
  $log = Join-Path $out "gl-$Angle.log"
  "$(Get-Date -Format HH:mm:ss) RUN gl $Angle"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here "stills_gl.mjs"), (Join-Path $out $Angle), $prof, "m=http://localhost:$Port/m", "m2=http://localhost:$Port/m2", "s=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^PAIR|^REFUSED|GL10|pageerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(400, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
}
"$(Get-Date -Format HH:mm:ss) done"
$global:LASTEXITCODE = 0
