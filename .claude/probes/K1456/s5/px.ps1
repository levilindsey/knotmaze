# K1456 S5 copy of s4/px.ps1 (stills_tlk.mjs copied into s5, profile k1456s5_pxprof; m2 = master again, the control) (stills wait for the lite program's hand-over; own profile).
# K1456 S1b pixel A/B (call through scripts/perf_lock.ps1): warm the profile on both builds (A_4, discarded), then
# stills_tlk.mjs on A_4, L, D_1 under gf in the fill and border looks. m = master, b = branch.
param([string]$M = "http://localhost:5975", [string]$B = "http://localhost:5976", [string]$Prof = "", [string]$Only = "warm,fill,border", [string]$FillLinks = "A_4,L", [int]$CapMin = 22)
$here = $PSScriptRoot
$prof = if ($Prof) { $Prof } else { Join-Path $env:TEMP "k1456s5_pxprof" }
$out = Join-Path $here "out\px"
New-Item -ItemType Directory -Force $out | Out-Null
$env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"; $env:PRELOAD = "1"
function Run-Capped([string]$name, [int]$capMin) {
  $log = Join-Path $out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here "stills_tlk.mjs"), (Join-Path $out $name), $prof, "m=$M", "m2=$M", "b=$B") -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^PAIR|pageerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
}
if ($Only -match "warm") { $env:LINKS = "A_4"; $env:TLK = "fill"; Run-Capped "warm" $CapMin }
if ($Only -match "fill") { $env:LINKS = $FillLinks; $env:TLK = "fill"; Run-Capped "fill" $CapMin }
if ($Only -match "border") { $env:LINKS = "D_1"; $env:TLK = "border"; Run-Capped "border" $CapMin }
"$(Get-Date -Format HH:mm:ss) done"

