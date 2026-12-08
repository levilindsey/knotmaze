# K1709 s2b: run mask.ts jobs in parallel. Each job line: "<tag>|<query>|<T1>|<T2>|<mask1>|<MASK0>|<GEST or ->"
#   pwsh .claude/probes/K1709/masks.ps1 -Root <checkout> -Jobs <file> [-Par 6]
# Outputs: out/mask_<tag>.txt (one file per job), and a one-line summary per job on stdout.
param([string]$Root, [string]$Jobs, [int]$Par = 6)
$here = $PSScriptRoot; $out = Join-Path $here 'out'; New-Item -ItemType Directory $out -Force | Out-Null
$lines = Get-Content $Jobs | Where-Object { $_ -match '\|' -and $_ -notmatch '^#' }
$running = @(); $queue = [System.Collections.Generic.Queue[string]]::new(); $lines | ForEach-Object { $queue.Enqueue($_) }
$mask = Join-Path $here 'mask.ts'
while ($queue.Count -gt 0 -or $running.Count -gt 0) {
  while ($running.Count -lt $Par -and $queue.Count -gt 0) {
    $f = $queue.Dequeue().Split('|')
    $env:MASK0 = $f[5]; if ($f[6] -ne '-') { $env:GEST = $f[6] } else { Remove-Item Env:GEST -ErrorAction SilentlyContinue }
    $running += Start-Process -FilePath node -ArgumentList @('scripts/run_node.mjs', $mask, "`"$($f[1])`"", $f[2], $f[3], $f[4]) -WorkingDirectory $Root -RedirectStandardOutput (Join-Path $out "mask_$($f[0]).txt") -RedirectStandardError (Join-Path $out "mask_$($f[0]).err") -NoNewWindow -PassThru
  }
  Start-Sleep -Milliseconds 300
  $running = @($running | Where-Object { -not $_.HasExited })
}
Remove-Item Env:GEST -ErrorAction SilentlyContinue; Remove-Item Env:MASK0 -ErrorAction SilentlyContinue
foreach ($l in $lines) {
  $t = $l.Split('|')[0]; $o = Join-Path $out "mask_$t.txt"
  $first = if (Test-Path $o) { Get-Content $o -TotalCount 1 } else { '' }
  if ($first -match '"sleptAt":([^,]+).*"mvEnd":([^,]+)') { "$t slept=$($Matches[1]) mvEnd=$($Matches[2])" } else { "$t ?? $((Get-Content (Join-Path $out "mask_$t.err") -TotalCount 2) -join ' ')" }
}
