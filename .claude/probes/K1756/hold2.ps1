# K1756 s1: one perf-lock hold for the landing checks: stills at rest (px\stills.mjs: m, m2 = master control, b =
# branch; settled hashes at SIMT), then npm test. Output to -Out; read the tails only.
#   & .\hold2.ps1 -Out <dir> -M http://localhost:5980/master -B http://localhost:5980/fix [-Links dy,A_4] [-Renderers today] [-NoTest]
param([string]$Out, [string]$M, [string]$B, [string]$Links = "dy,A_4", [string]$Renderers = "today", [switch]$NoTest, [int]$CapMin = 10)
$here = $PSScriptRoot
$repo = (Resolve-Path "$here\..\..\..").Path
New-Item -ItemType Directory $Out -Force | Out-Null
$env:LINKS = $Links; $env:RENDERERS = $Renderers; $env:SIMT = "20"; $env:DSF = "2"; $env:PRELOAD = "1"; $env:MASKY = "20,200"
$prof = "$env:TEMP\k1756s1\stillprof"
"$(Get-Date -Format HH:mm:ss) stills $Links $Renderers"
$p = Start-Process -FilePath node -ArgumentList @("$here\px\stills.mjs", "$Out\px", $prof, "m=$M", "m2=$M", "b=$B") -NoNewWindow -PassThru -RedirectStandardOutput "$Out\px.log" -RedirectStandardError "$Out\px.err"
if (-not $p.WaitForExit($CapMin * 60000)) {
  "  KILLED at $CapMin min"
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
}
Get-Content "$Out\px.log" | Where-Object { $_ -match '^PAIR|^REFUSED|^\[|error' } | ForEach-Object { "  " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
Get-Content "$Out\px.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR " + $_.Substring(0, [Math]::Min(200, $_.Length)) }
if (-not $NoTest) {
  "$(Get-Date -Format HH:mm:ss) npm test"
  Push-Location $repo
  npm test *> "$Out\test.log"
  "  exit $LASTEXITCODE"
  Pop-Location
  Get-Content "$Out\test.log" -Tail 15
}
"$(Get-Date -Format HH:mm:ss) hold done"
