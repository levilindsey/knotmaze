# K1456 S1d step 3 (call through scripts/perf_lock.ps1): px.ps1's stills (A_4, L, D_1 under gf, fill and border)
# or mv.mjs's move on A_4 with the pulse lit, master vs c2, on a kept (warm) profile.
#   & .\s1d_px.ps1 -Part stills|mv -Out <dir> -Prof <profileDir>
param([Parameter(Mandatory)][ValidateSet("stills", "mv")][string]$Part, [Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof,
  [string]$M = "http://localhost:5970/m", [string]$B = "http://localhost:5971/c2")
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"
function Run-Capped([string]$script, [string]$name, [int]$capMin) {
  $log = Join-Path $Out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here $script), (Join-Path $Out $name), $Prof, "m=$M", "b=$B") -NoNewWindow -PassThru `
    -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($capMin * 60000)) {
    "  KILLED at $capMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^(PAIR|REFUSED|LIT)|pageerror|move e' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
}
if ($Part -eq "stills") {
  $env:LINKS = "A_4,L,D_1"; $env:TLK = "fill"; Run-Capped "stills_tlk.mjs" "fill" 10
  $env:LINKS = "A_4,L,D_1"; $env:TLK = "border"; Run-Capped "stills_tlk.mjs" "border" 10
} else {
  $env:LOOKS = "fill,border"; Run-Capped "mv.mjs" "mv" 15
}
"$(Get-Date -Format HH:mm:ss) done"
$global:LASTEXITCODE = 0
