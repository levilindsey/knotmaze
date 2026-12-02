# K1643 s11: the s8 bench (whole step, M = master copy vs C = this branch) per probe scheme. Run under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1643 s11" -What "node bench" -Cmd "& '.claude/probes/K1643s11/time.ps1' -Schemes 'a|b'"
param([string]$Schemes, [string]$Only = 'A,D,L', [int]$Rounds = 3, [string]$Out = '.claude/probes/K1643s11/out')
foreach ($s in $Schemes.Split('|')) {
  $env:K1643S11 = $s
  $tag = ($s -replace '[^a-z0-9]+', '_')
  node scripts/run_node.mjs .claude/probes/K1643s8/bench.ts .claude/probes/K1643s11/master . $Rounds 40 $Only *> "$Out/time_$tag.txt"
  Select-String -Path "$Out/time_$tag.txt" -Pattern '^SUMMARY' | ForEach-Object { "$s | $($_.Line -replace ';.*$', '')" }
}
Remove-Item Env:K1643S11
