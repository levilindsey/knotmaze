# K1805 s10: one perf-lock hold of drag10.mjs. Serves the builds (tag=<dir under $Root>) on $Port with K1456's
# serve_multi.mjs, runs drag10.mjs with the env the caller set (LINKS, ROUNDS, KINDS, GPUT, PROF, UNCAP), stops the
# server. Run it through scripts/perf_lock.ps1:
#   pwsh scripts/perf_lock.ps1 -Owner <o> -What <w> -Cmd "& '<this>' -Out <json> -Prof <dir> -Builds m=k1805s7-b\1215e887b"
param(
  [Parameter(Mandatory)][string]$Out,
  [Parameter(Mandatory)][string]$Prof,
  [Parameter(Mandatory)][string[]]$Builds,
  [string]$Root = $env:TEMP,
  [int]$Port = 5391,
  [string]$Log = ''
)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$serve = Join-Path $here '..\..\K1456\s1\serve_multi.mjs'
$srv = Start-Process -FilePath node -ArgumentList (@($serve, $Port, $Root) + $Builds) -PassThru -WindowStyle Hidden
try {
  Start-Sleep -Milliseconds 800
  $args2 = @((Join-Path $here 'drag10.mjs'), $Prof, $Out) + ($Builds | ForEach-Object { $t = $_.Split('=')[0]; "$t=http://127.0.0.1:$Port/$t" })
  if ($Log) { & node @args2 *>&1 | Tee-Object -FilePath $Log } else { & node @args2 }
  $code = $LASTEXITCODE
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
exit $code
