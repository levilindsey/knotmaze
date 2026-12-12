# K1805 s5b item 4, third check: which page switch hangs Chrome's GPU process. caprep1 showed a GPU process exit
# (exit_code=2) 86-113 s after every GL page closed, when the next page was WebGPU. Here one browser loads, in order,
# the backends in -Seq (gl = the plain link), each page waiting for gf's first pass, so a GL->GL switch and a
# GL->WebGPU switch are both timed. wgload.mjs's mode "same" (one browser, profile deleted by exact name after).
#   pwsh .claude/probes/K1805/s5b/seqload.ps1 -Out <dir> [-Seq gl,gl,wgpu,wgpu] [-Scene L] [-Port 5989] [-Deadline <HH:mm>]
param([string]$Sha = "92a629cc6", [int]$Port = 5989, [string]$Scene = "L", [string]$Seq = "gl,gl,wgpu,wgpu",
  [string]$Deadline = "", [int]$Limit = 200, [Parameter(Mandatory)][string]$Out)
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")).Path
$kit = Join-Path $repo ".claude\probes\K1805\kit"
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = (Resolve-Path $Out).Path
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
$server = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $repo ".claude\probes\K1456\s1\serve_multi.mjs"), "$Port", $kit, "b=build-$Sha") `
  -RedirectStandardOutput (Join-Path $Out "serve.out.txt") -RedirectStandardError (Join-Path $Out "serve.err.txt")
$n = @($Seq -split ",").Count
try {
  Start-Sleep -Seconds 1
  $env:SCENE = $Scene; $env:SEQ = $Seq; $env:LIMIT = "$Limit"
  if ($Deadline) { $env:DEADLINE = "$([DateTimeOffset]::new([datetime]::ParseExact($Deadline, 'HH:mm', $null)).ToUnixTimeMilliseconds())" }
  node (Join-Path $PSScriptRoot "wgload.mjs") "http://localhost:$Port/b" $Out same $n seq *> (Join-Path $Out "seq.out.txt")
  "exit $LASTEXITCODE" | Out-File -Append -Encoding utf8 (Join-Path $Out "seq.out.txt")
} finally {
  $env:SCENE = $null; $env:SEQ = $null; $env:LIMIT = $null; $env:DEADLINE = $null
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
}
