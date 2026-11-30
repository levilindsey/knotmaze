# K1648 s1: serve a built dist folder with vite preview on one port, refuse a busy port, check the listener serves
# that build (index.html bytes), and write the server's PID to serve_<port>.pid. -Stop kills it.
#   & .\serve.ps1 -Build .\builds\m -Port 5830      & .\serve.ps1 -Port 5830 -Stop
param([string]$Build, [Parameter(Mandatory)][int]$Port, [switch]$Stop)
$here = $PSScriptRoot
$pidFile = Join-Path $here "serve_$Port.pid"
if ($Stop) {
  if (Test-Path $pidFile) {
    $id = [int](Get-Content $pidFile)
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $id -Force -ErrorAction SilentlyContinue; Remove-Item $pidFile
  }
  return
}
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is busy" }
$wt = (Resolve-Path (Join-Path $here '..\..\..')).Path
$b = (Resolve-Path $Build).Path
$p = Start-Process -FilePath node -ArgumentList @("$wt\node_modules\vite\bin\vite.js", 'preview', '--outDir', "`"$b`"", '--port', "$Port", '--strictPort') `
  -WorkingDirectory $wt -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $here "serve_$Port.log") -RedirectStandardError (Join-Path $here "serve_$Port.err")
Set-Content $pidFile $p.Id
$want = Get-Content (Join-Path $b 'index.html') -Raw
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Milliseconds 250
  try { $got = (Invoke-WebRequest "http://localhost:$Port/" -UseBasicParsing -TimeoutSec 2).Content } catch { continue }
  if ($got -eq $want) { "serving $b on :$Port (pid $($p.Id))"; return }
  throw "port $Port serves something else"
}
throw "no listener on :$Port"
