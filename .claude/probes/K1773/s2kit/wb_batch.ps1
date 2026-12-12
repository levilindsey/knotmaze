# K1773 s2: the browser worker bench batch (call through scripts/perf_lock.ps1 from the checkout).
param([string]$Out = (Join-Path $env:TEMP 'k1773s2-wasm'), [int]$Port = 5731, [string]$Tag = 'wb')
$o = Join-Path $PSScriptRoot 'out'
node (Join-Path $PSScriptRoot 'wb.mjs') $Out $Port A 3 (Join-Path $o "${Tag}_A.txt") | Select-String 'SUMMARY|digest|DIVERGE|ERROR|TIMEOUT'
node (Join-Path $PSScriptRoot 'wb.mjs') $Out $Port L 3 (Join-Path $o "${Tag}_L.txt") | Select-String 'SUMMARY|digest|DIVERGE|ERROR|TIMEOUT'
node (Join-Path $PSScriptRoot 'wb.mjs') $Out $Port A 2 (Join-Path $o "${Tag}_A_spin5.txt") v=M,CW spin=5 | Select-String 'SUMMARY|digest|DIVERGE|ERROR|TIMEOUT'
node (Join-Path $PSScriptRoot 'wb.mjs') $Out $Port A 2 (Join-Path $o "${Tag}_A_spin11.txt") v=M,CW spin=11 | Select-String 'SUMMARY|digest|DIVERGE|ERROR|TIMEOUT'
exit 0
