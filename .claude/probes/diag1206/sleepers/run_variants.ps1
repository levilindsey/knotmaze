# diag1206 sleepers: run variant.ts over cases x variants, at most $Par node processes at once
# (keep it low while another session holds the perf lock). Appends one JSON line per run.
#   pwsh .claude/probes/diag1206/sleepers/run_variants.ps1 -Variants control,weld1 -Out out/var.jsonl [-Par 3]
param([string[]]$Variants = @('control'), [string]$Out = '.claude/probes/diag1206/sleepers/out/var.jsonl', [int]$Par = 3,
  [string[]]$Cases = @('?7&gs=6|3.5|30', '?7&gs=6|3.5|50', '?11&gs=6|3.5|30', '?11&gs=6|3.5|50', '?13&gs=6|3.5|50', '?19&gs=6|3.5|40', '?31&gs=6|3|50', '?31&gs=6|3.5|30'),
  [int]$Settle = 1500, [int]$Run = 750)
$tmp = Join-Path $env:TEMP "diagslp_var"; New-Item -ItemType Directory $tmp -Force | Out-Null
$Variants = @($Variants | ForEach-Object { $_ -split ',' }); $Cases = @($Cases | ForEach-Object { $_ -split ',' })
$queue = [System.Collections.Generic.Queue[object]]::new()
$i = 0
foreach ($v in $Variants) { foreach ($c in $Cases) { $p = $c -split '\|'; $queue.Enqueue(@($p[0], $p[1], $p[2], $v, $i)); $i++ } }
$running = @()
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  while ($running.Count -lt $Par -and $queue.Count -gt 0) {
    $j = $queue.Dequeue()
    $running += Start-Process -FilePath node -ArgumentList @('.claude/probes/K1638/run_ts.mjs', '.claude/probes/diag1206/sleepers/variant.ts', "`"$($j[0])`"", $j[1], $j[2], $j[3], $Settle, $Run) -RedirectStandardOutput "$tmp/$($j[4]).out" -RedirectStandardError "$tmp/$($j[4]).err" -NoNewWindow -PassThru
  }
  Start-Sleep -Milliseconds 300
  $running = @($running | Where-Object { -not $_.HasExited })
}
for ($k = 0; $k -lt $i; $k++) { $l = Get-Content "$tmp/$k.out" -TotalCount 1; if ($l) { $l | Out-File -Append -Encoding utf8 $Out } else { "{`"err`":$k}" | Out-File -Append -Encoding utf8 $Out } }
Remove-Item $tmp -Recurse -Force
