# K1805 s5b item 4: serve the run1 build (kit/build-<sha>) and run wgload.mjs: fresh x N1, then same x N2, stopping
# new loads Budget minutes after the start. Run under the perf lock (a WebGPU load is GPU-heavy):
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1805 s5b agent" -What "wgload" -Cmd "& '<this>' -Out <dir>"
param([string]$Sha = "92a629cc6", [int]$Port = 5987, [int]$Fresh = 3, [int]$Same = 4, [int]$Budget = 22, [Parameter(Mandatory)][string]$Out)
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")).Path
$kit = Join-Path $repo ".claude\probes\K1805\kit"
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
$server = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $repo ".claude\probes\K1456\s1\serve_multi.mjs"), "$Port", $kit, "b=build-$Sha") `
  -RedirectStandardOutput (Join-Path $Out "serve.out.txt") -RedirectStandardError (Join-Path $Out "serve.err.txt")
try {
  Start-Sleep -Seconds 1
  $env:DEADLINE = [string]([DateTimeOffset]::Now.AddMinutes($Budget).ToUnixTimeMilliseconds())
  $chromes = { Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' } | ForEach-Object { ($_.CommandLine -replace '^.*--user-data-dir=("?)([^" ]+).*$', '$2') } }
  "browsers before: $((& $chromes) -join '; ')" | Out-File -Append -Encoding utf8 (Join-Path $Out "browsers.txt")
  if ($Fresh -gt 0) { node (Join-Path $PSScriptRoot "wgload.mjs") "http://localhost:$Port/b" $Out fresh $Fresh fresh *> (Join-Path $Out "fresh.out.txt") }
  "browsers between: $((& $chromes) -join '; ')" | Out-File -Append -Encoding utf8 (Join-Path $Out "browsers.txt")
  if ($Same -gt 0) { node (Join-Path $PSScriptRoot "wgload.mjs") "http://localhost:$Port/b" $Out same $Same same *> (Join-Path $Out "same.out.txt") }
  "browsers after: $((& $chromes) -join '; ')" | Out-File -Append -Encoding utf8 (Join-Path $Out "browsers.txt")
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  $env:DEADLINE = $null
}
exit 0
