# K1456 S1e: one capped stills_tlk run (one link, one look, several builds; every build compared with the first) in
# one Chrome on the given profile. Call under scripts/perf_lock.ps1. stills_tlk logs its stages and, every 30 s
# while a load waits, the page's state, so a load killed at the cap says what it waited for.
#   & .\s1e_run.ps1 -Out <dir> -Prof <profileDir> -Link A_4 -Look fill -Builds m=http://localhost:5970/m,b=... -CapMin 20
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Prof, [Parameter(Mandatory)][string]$Link,
  [Parameter(Mandatory)][string]$Look, [Parameter(Mandatory)][string[]]$Builds, [int]$CapMin = 20)
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$env:RENDERERS = "gf"; $env:SIMT = "20"; $env:DSF = "2"; $env:LINKS = $Link; $env:TLK = $Look
$env:PRELOAD = "1" # every shot takes the warm path (stills_tlk.mjs: a cold compile's shot and a warm one differ on master alone)
$name = "${Link}_$Look"
$log = Join-Path $Out "$name.log"
"$(Get-Date -Format HH:mm:ss) RUN $name ($($Builds -join ' '))"
$p = Start-Process -FilePath node -ArgumentList (@((Join-Path $here "stills_tlk.mjs"), (Join-Path $Out $name), $Prof) + $Builds) -NoNewWindow -PassThru `
  -RedirectStandardOutput $log -RedirectStandardError "$log.err"
if (-not $p.WaitForExit($CapMin * 60000)) {
  "  KILLED at $CapMin min; last lines:"
  Get-Content $log -Tail 4 | ForEach-Object { "    " + $_.Substring(0, [Math]::Min(400, $_.Length)) }
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
Get-Content $log -ErrorAction SilentlyContinue | Where-Object { $_ -match '^(PAIR|REFUSED)|pageerror|gf pass' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(240, $_.Length)) }
"$(Get-Date -Format HH:mm:ss) done $name"
$global:LASTEXITCODE = 0
