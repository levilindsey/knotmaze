# K1773 s2: log what else uses CPU during a run: every 5 s, the top processes by CPU seconds in that window, with
# chrome and node summed (they are the run itself) and everything else named. pwsh cpusample.ps1 <out.txt> <seconds>
param([string]$OutFile, [int]$Seconds = 480)
$prev = @{}; foreach ($p in Get-Process) { $prev[$p.Id] = $p.CPU }
$end = (Get-Date).AddSeconds($Seconds)
while ((Get-Date) -lt $end) {
  Start-Sleep -Seconds 5
  $rows = @(); $run = 0.0
  foreach ($p in Get-Process) {
    $c = $p.CPU; if ($null -eq $c) { continue }
    $d = $c - ($(if ($prev.ContainsKey($p.Id)) { $prev[$p.Id] } else { 0 })); $prev[$p.Id] = $c
    if ($p.ProcessName -in 'chrome', 'node') { $run += $d } elseif ($d -gt 0.25) { $rows += "$($p.ProcessName)[$($p.Id)] $([math]::Round($d, 1))" }
  }
  Add-Content $OutFile "$(Get-Date -Format HH:mm:ss) run(chrome+node) $([math]::Round($run, 1)) cpu-s/5s | other: $($rows -join ', ')"
}
