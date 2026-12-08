# K1456 S1d: is step 3's A_4 difference c2's or the run's? stills_tlk on A_4, fill and border, master / c2 / master
# again in one Chrome (pairs m-b and m-m2), on the kept profile. Call under the perf lock.
#   & .\s1d_rep.ps1 -Out <dir> -Prof <profileDir>
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof,
  [string]$M = "http://localhost:5970/m", [string]$B = "http://localhost:5971/c2")
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"; $env:LINKS = "A_4"
foreach ($look in "fill", "border") {
  $env:TLK = $look
  $log = Join-Path $Out "$look.log"
  "$(Get-Date -Format HH:mm:ss) RUN rep $look"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here "stills_tlk.mjs"), (Join-Path $Out $look), $Prof, "m=$M", "b=$B", "m2=$M") -NoNewWindow -PassThru `
    -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit(6 * 60000)) {
    "  KILLED at 6 min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^(PAIR|REFUSED)|pageerror' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
}
"$(Get-Date -Format HH:mm:ss) rep done"
$global:LASTEXITCODE = 0
