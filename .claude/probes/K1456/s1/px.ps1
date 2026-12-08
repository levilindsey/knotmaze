# K1456 S1b pixel A/B (call through scripts/perf_lock.ps1): warm the profile on both builds (A_4, discarded), then
# stills_tlk.mjs on A_4, L, D_1 under gf in the fill and border looks. m = master, b = branch.
param([string]$M = "http://localhost:5970", [string]$B = "http://localhost:5971")
$here = $PSScriptRoot
$prof = Join-Path $env:TEMP "k1456s1b_pxprof"
$out = Join-Path $here "out\px"
New-Item -ItemType Directory -Force $out | Out-Null
$env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"
function Run-Capped([string]$name, [int]$capMin) {
  $log = Join-Path $out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here "stills_tlk.mjs"), (Join-Path $out $name), $prof, "m=$M", "b=$B") -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^PAIR|pageerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
}
$env:LINKS = "A_4"; $env:TLK = "fill"; Run-Capped "warm" 10
$env:LINKS = "A_4,L,D_1"; $env:TLK = "fill"; Run-Capped "fill" 9
$env:LINKS = "A_4,L,D_1"; $env:TLK = "border"; Run-Capped "border" 9
"$(Get-Date -Format HH:mm:ss) done"