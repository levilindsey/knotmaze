# K1673 s2: serve a built folder on a port (vite preview, background), refusing a busy port, and check that the
# listener serves that folder's index.html. Writes out/srv<port>.pid. Stop with srv.ps1 -Port <p> -Stop.
#   pwsh srv.ps1 -Port 5850 -Dir <build folder>
param([int]$Port, [string]$Dir = "", [switch]$Stop)
$here = $PSScriptRoot
$repo = Resolve-Path (Join-Path $here "..\..\..")
$pidf = Join-Path $here "out\srv$Port.pid"
if ($Stop) {
  if (Test-Path $pidf) {
    $id = [int](Get-Content $pidf)
    Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
    # the node (vite) left behind by that pwsh
    Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | ForEach-Object {
      $c = Get-CimInstance Win32_Process -Filter "ProcessId=$($_.OwningProcess)"
      if ($c.CommandLine -match "vite" -and $c.CommandLine -match "$Port") { Stop-Process -Id $_.OwningProcess -Force }
    }
    [IO.File]::Delete($pidf)
    "stopped $Port"
  } else { "no pid file for $Port" }
  exit 0
}
if (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue) { throw "port $Port busy" }
$log = Join-Path $here "out\srv$Port.log"
$cmd = "Set-Location '$repo'; npx vite preview --outDir '$Dir' --host 127.0.0.1 --port $Port --strictPort *> '$log'"
$pr = Start-Process pwsh -ArgumentList "-NoProfile", "-Command", $cmd -WindowStyle Hidden -PassThru
Set-Content $pidf $pr.Id
$r = $null
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Milliseconds 500
  try { $r = Invoke-WebRequest "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 2; break } catch { }
}
$want = Get-Content -Raw (Join-Path $Dir "index.html")
if ($r -and $r.Content -eq $want) { "serving $Dir on $Port (pid $($pr.Id)): index.html matches" } else { throw "listener on $Port does not serve $Dir" }
