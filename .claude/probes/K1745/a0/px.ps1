# K1745 a0 copy of K1456/s5/px.ps1: both renderers (RENDERERS=today,gf), this folder's stills_tlk.mjs, and a "stale"
# phase (?1 on the default renderer: master, the branch, and the branch with &rp=sdf, &gln=1, &gln=0 appended).
# m = master, m2 = master again (the control), b = branch. Call the measured phases through scripts/perf_lock.ps1;
# warm runs outside the lock.
param([string]$M, [string]$B, [Parameter(Mandatory)][string]$Prof, [string]$Only = "warm,fill,border", [string]$FillLinks = "A_4,L", [int]$CapMin = 12, [string]$Renderers = "today,gf")
$here = $PSScriptRoot
$out = Join-Path $here "out\px"
New-Item -ItemType Directory -Force $out | Out-Null
$env:RENDERERS = $Renderers; $env:SIMT = "20"; $env:DSF = "2"; $env:PRELOAD = "1"
function Run-Capped([string]$name, [int]$capMin, [string[]]$tags) {
  $log = Join-Path $out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList (@((Join-Path $here "stills_tlk.mjs"), (Join-Path $out $name), $Prof) + $tags) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^PAIR|^REFUSED|pageerror|consoleerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
  # the build each shot came from (its stamp)
  Get-Content $log -ErrorAction SilentlyContinue | ForEach-Object { if ($_ -match '^\[(\S+)\] hash (\S+).*stamp (.*)$') { "  shot $($Matches[1]) hash $($Matches[2]) stamp $($Matches[3].Substring(0, [Math]::Min(40, $Matches[3].Length)))" } }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
}
$std = @("m=$M", "m2=$M", "b=$B")
if ($Only -match "warm") { $env:LINKS = "A_4"; $env:TLK = "fill"; Run-Capped "warm" $CapMin $std }
if ($Only -match "fill") { $env:LINKS = $FillLinks; $env:TLK = "fill"; Run-Capped "fill" $CapMin $std }
if ($Only -match "border") { $env:LINKS = "D_1"; $env:TLK = "border"; Run-Capped "border" $CapMin $std }
if ($Only -match "stale") {
  $env:LINKS = "D1"; $env:TLK = ""; $env:RENDERERS = "today"
  Run-Capped "stale" $CapMin @("m=$M", "b=$B", "bsdf=$B|&rp=sdf", "bgln1=$B|&gln=1", "bgln0=$B|&gln=0")
}
"$(Get-Date -Format HH:mm:ss) done"
