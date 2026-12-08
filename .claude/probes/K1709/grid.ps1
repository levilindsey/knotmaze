# K1709: K1698's grid.ps1 (grid_var.ts shards) with its own temp folder per tag and a
# -Root, so a master baseline copy and the branch can run side by side.
#   pwsh .claude/probes/K1709/grid.ps1 -Root <checkout> -Set 1 -Out <abs.jsonl> -Tag <name> [-Variant control]
param([string]$Root, [int]$Set = 1, [string]$Out, [string]$Tag = 'run', [string]$Variant = 'control', [int]$Par = 3, [int]$NSh = 3, [int]$MaxF = 400)
$tmp = Join-Path $env:TEMP "k1709_grid_$Tag"; New-Item -ItemType Directory $tmp -Force | Out-Null
New-Item -ItemType Directory (Split-Path $Out) -Force | Out-Null
if (Test-Path $Out) { Remove-Item $Out }
$queue = [System.Collections.Generic.Queue[object]]::new(); $i = 0
for ($s = 0; $s -lt $NSh; $s++) { $queue.Enqueue(@($s, $i)); $i++ }
$running = @()
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  while ($running.Count -lt $Par -and $queue.Count -gt 0) {
    $j = $queue.Dequeue()
    $running += Start-Process -FilePath node -ArgumentList @('scripts/run_node.mjs', '.claude/probes/diag1206/sleepers/grid_var.ts', $Variant, $MaxF, $j[0], $NSh, $Set) -WorkingDirectory $Root -RedirectStandardOutput "$tmp/$($j[1]).out" -RedirectStandardError "$tmp/$($j[1]).err" -NoNewWindow -PassThru
  }
  Start-Sleep -Milliseconds 300
  $running = @($running | Where-Object { -not $_.HasExited })
}
for ($k = 0; $k -lt $i; $k++) { Get-Content "$tmp/$k.out" | Out-File -Append -Encoding utf8 $Out }
Get-ChildItem $tmp -File | Remove-Item
Remove-Item $tmp
