# K1424 s4 (s6 copy: k1424s7 profiles, PRELOAD=1): run capture jobs in order (call inside scripts/perf_lock.ps1 -Cmd). BIG (2400x1600) except s7.
#   pwsh jobs.ps1 -Jobs "5990|m|A_4|today|8", "5991|c1|A_4|gf|8" [-Census m]
# Each job: port | build name (out dir; its part before any @ names the warm profile k1424s7-prof-<name>) | maze | today|gf | moves.
# gf walks (moves > 0) read today's census of the same maze from out/<Census>/<maze>/today (the screen centres).
param([string[]]$Jobs, [string]$Census = 'm')
$here = $PSScriptRoot
$Jobs = @($Jobs | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$env:BIG = '1'; $env:PRELOAD = '1'
foreach ($j in $Jobs) {
  $port, $build, $mz, $md, $mv = $j -split '\|'
  $env:PROFILE = Join-Path $env:TEMP "k1424s7-prof-$(($build -split '@')[0])"
  $out = Join-Path $here "out/$build/$mz/$md"
  if ($md -eq 'gf' -and [int]$mv -gt 0) { $env:CENSUS = Join-Path $here "out/$Census/$mz/today/census.json" } else { Remove-Item Env:CENSUS -ErrorAction SilentlyContinue }
  "== $j $((Get-Date).ToString('HH:mm:ss'))"
  node (Join-Path $here cap.mjs) "http://localhost:$port" $out $mz $md $mv 2>&1 | Select-Object -Last 3
}
$env:BIG = $null
"== done $((Get-Date).ToString('HH:mm:ss'))"
exit 0
