# diag1206 sleepers: grid_var.ts for each variant in $NSh shards, at most $Par node processes at once.
#   pwsh run_grid.ps1 -Variants 'control,skip=3' -Out out/gridvar.jsonl [-Par 3] [-NSh 3] [-Set 1] [-MaxF 400]
param([string]$Variants = 'control', [string]$Out = '.claude/probes/diag1206/sleepers/out/gridvar.jsonl', [int]$Par = 3, [int]$NSh = 3, [int]$Set = 1, [int]$MaxF = 400)
$tmp = Join-Path $env:TEMP "diagslp_grid"; New-Item -ItemType Directory $tmp -Force | Out-Null
$queue = [System.Collections.Generic.Queue[object]]::new(); $i = 0
foreach ($v in ($Variants -split ',')) { for ($s = 0; $s -lt $NSh; $s++) { $queue.Enqueue(@($v, $s, $i)); $i++ } }
$running = @()
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  while ($running.Count -lt $Par -and $queue.Count -gt 0) {
    $j = $queue.Dequeue()
    $running += Start-Process -FilePath node -ArgumentList @('.claude/probes/K1638/run_ts.mjs', '.claude/probes/diag1206/sleepers/grid_var.ts', $j[0], $MaxF, $j[1], $NSh, $Set) -RedirectStandardOutput "$tmp/$($j[2]).out" -RedirectStandardError "$tmp/$($j[2]).err" -NoNewWindow -PassThru
  }
  Start-Sleep -Milliseconds 300
  $running = @($running | Where-Object { -not $_.HasExited })
}
for ($k = 0; $k -lt $i; $k++) { Get-Content "$tmp/$k.out" | Out-File -Append -Encoding utf8 $Out }
Remove-Item $tmp -Recurse -Force
