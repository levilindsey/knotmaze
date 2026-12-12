# K1773 s2: exact_app.mjs on the master (m) and WASM (w) builds, served by K1456's serve_multi.mjs. perf lock.
$o = Join-Path $PSScriptRoot 'out'; $root = Join-Path $env:TEMP 'k1773s2-prev'
$srv = Start-Process node -ArgumentList @((Join-Path $PSScriptRoot '..\..\K1456\s1\serve_multi.mjs'), '5953', $root, 'm=0d0366f34', 'w=w') -PassThru -WindowStyle Hidden
try {
  Start-Sleep -Seconds 1
  node (Join-Path $PSScriptRoot 'exact_app.mjs') (Join-Path $o 'exact_app.txt') 2 'http://localhost:5953/m/' 'http://localhost:5953/w/'
  "exit $LASTEXITCODE"
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
exit 0
