# K1698: grid_var.ts shards via the tracked Node runner (run_grid.ps1's
# K1638 runner is untracked in the main checkout, absent here).
#   pwsh .claude/probes/K1698/grid.ps1 -Set 1 -Out .claude/probes/K1698/out/grid1.jsonl [-Variant control]
param([int]$Set = 1, [string]$Out = '.claude/probes/K1698/out/grid.jsonl', [string]$Variant = 'control', [int]$Par = 3, [int]$NSh = 3, [int]$MaxF = 400)
$root = (Resolve-Path "$PSScriptRoot/../../..").Path
$tmp = Join-Path $env:TEMP "k1698_grid"; New-Item -ItemType Directory $tmp -Force | Out-Null
New-Item -ItemType Directory (Split-Path $Out) -Force | Out-Null
if (Test-Path $Out) { Remove-Item $Out }
$queue = [System.Collections.Generic.Queue[object]]::new(); $i = 0
for ($s = 0; $s -lt $NSh; $s++) { $queue.Enqueue(@($s, $i)); $i++ }
$running = @()
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  while ($running.Count -lt $Par -and $queue.Count -gt 0) {
    $j = $queue.Dequeue()
    $running += Start-Process -FilePath node -ArgumentList @('scripts/run_node.mjs', '.claude/probes/diag1206/sleepers/grid_var.ts', $Variant, $MaxF, $j[0], $NSh, $Set) -WorkingDirectory $root -RedirectStandardOutput "$tmp/$($j[1]).out" -RedirectStandardError "$tmp/$($j[1]).err" -NoNewWindow -PassThru
  }
  Start-Sleep -Milliseconds 300
  $running = @($running | Where-Object { -not $_.HasExited })
}
for ($k = 0; $k -lt $i; $k++) { Get-Content "$tmp/$k.out" | Out-File -Append -Encoding utf8 $Out }
Remove-Item $tmp -Recurse -Force
