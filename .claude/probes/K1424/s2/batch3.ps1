$here = $PSScriptRoot
$env:PROFILE = Join-Path $env:TEMP 'k1424s2-prof-master'
"== restM2 L gf rest $((Get-Date).ToString('HH:mm:ss'))"
node (Join-Path $here cap.mjs) 'http://localhost:5940' (Join-Path $here 'out/rest/restM2/L') L gf 0 2>&1 | Select-Object -Last 4
$env:PROFILE = Join-Path $env:TEMP 'k1424s2-prof-after'
"== restA2 L gf rest $((Get-Date).ToString('HH:mm:ss'))"
node (Join-Path $here cap.mjs) 'http://localhost:5942' (Join-Path $here 'out/rest/restA2/L') L gf 0 2>&1 | Select-Object -Last 4
$env:PROFILE = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
