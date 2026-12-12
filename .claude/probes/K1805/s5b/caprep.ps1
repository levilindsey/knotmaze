# K1805 s5b item 4, second check: repeat run1's capture sequence in ONE browser (cap.mjs as gf_same.ps1 runs it: one
# Chrome, one profile, a new page per load, tags gl,wg,gl2,wg2 per scene), unlocked like run1 (a pixel capture), with
# Chrome's own log on (CHROME_LOG=1) and a sampler that writes, every 30 s, the browsers running (user-data-dir of each
# non-child chrome.exe) and the perf lock's holder, so a recurrence comes with what ran beside it.
#   pwsh .claude/probes/K1805/s5b/caprep.ps1 -Out <dir> [-Scenes A_4,D_1,L] [-Port 5988]
param([string]$Sha = "92a629cc6", [int]$Port = 5988, [string]$Scenes = "A_4,D_1,L", [string]$Tags = "gl,wg,gl2,wg2",
  [Parameter(Mandatory)][string]$Out)
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")).Path
$kit = Join-Path $repo ".claude\probes\K1805\kit"
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = (Resolve-Path $Out).Path
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
$profileName = "gfsame-k1805s5b-caprep-{0}" -f (Get-Date -Format "HHmmss")
$chromeProfile = Join-Path $env:TEMP $profileName
$server = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $repo ".claude\probes\K1456\s1\serve_multi.mjs"), "$Port", $kit, "b=build-$Sha") `
  -RedirectStandardOutput (Join-Path $Out "serve.out.txt") -RedirectStandardError (Join-Path $Out "serve.err.txt")
$sampler = Start-Job -ArgumentList (Join-Path $Out "sampler.txt"), (Join-Path $env:TEMP "claude-perf.lock") -ScriptBlock {
  param($file, $lock)
  while ($true) {
    $b = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' } |
      ForEach-Object { ($_.CommandLine -replace '^.*--user-data-dir=("?)([^" ]+).*$', '$2') }
    $l = if (Test-Path -LiteralPath $lock) { (Get-Content -LiteralPath $lock -Raw).Trim() } else { "-" }
    "{0}`tbrowsers {1}: {2}`tlock: {3}" -f (Get-Date -Format "HH:mm:ss"), @($b).Count, ($b -join "; "), $l | Out-File -Append -Encoding utf8 $file
    Start-Sleep -Seconds 30
  }
}
$code = -1
try {
  Start-Sleep -Seconds 1
  $env:SCENES = $Scenes; $env:CHROME_LOG = "1"
  "start $(Get-Date -Format 'HH:mm:ss') profile $profileName port $Port scenes $Scenes tags $Tags" | Out-File -Encoding utf8 (Join-Path $Out "run.txt")
  node (Join-Path $repo "scripts\gf_same\cap.mjs") (Join-Path $Out "cap") $chromeProfile "http://localhost:$Port/b" $Tags *> (Join-Path $Out "cap.log")
  $code = $LASTEXITCODE
  "end $(Get-Date -Format 'HH:mm:ss') cap exit $code" | Out-File -Append -Encoding utf8 (Join-Path $Out "run.txt")
} finally {
  $env:SCENES = $null; $env:CHROME_LOG = $null
  Stop-Job $sampler -ErrorAction SilentlyContinue; Remove-Job $sampler -Force -ErrorAction SilentlyContinue
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  Start-Sleep -Seconds 2
  $log = Join-Path $chromeProfile "chrome_debug.log"
  if (Test-Path -LiteralPath $log) { Copy-Item -LiteralPath $log (Join-Path $Out "chrome_debug.log") }
}
exit $code
