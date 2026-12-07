$here = $PSScriptRoot
$env:BIG = '1'
$env:PROFILE = Join-Path $env:TEMP 'k1424s2-prof-dbg'
"== dbgB A_4 gf $((Get-Date).ToString('HH:mm:ss'))"
node (Join-Path $here cap.mjs) 'http://localhost:5941' (Join-Path $here 'out/dbgB/A_4/gf') A_4 gf 8 2>&1 | Select-Object -Last 4
$env:BIG = $null
$env:PROFILE = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
