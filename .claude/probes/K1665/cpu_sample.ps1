# K1665 s1: sample the CPU of the Chrome GPU process(es) whose command line holds -Match (a profile-dir fragment),
# every -Every seconds for -Seconds: the process's CPU seconds, its busiest thread's, and the machine's total CPU %.
# A cold link that is one CPU-bound FXC compile shows one thread gaining ~1 s per wall second.
#   pwsh cpu_sample.ps1 -Match k1665-cw- -Out <csv> [-Seconds 300] [-Every 5]
param([string]$Match, [string]$Out, [int]$Seconds = 300, [int]$Every = 5)
"t,pid,cpu_s,top_thread_s,top_tid,threads,machine_pct" | Set-Content $Out
$t0 = Get-Date
while (((Get-Date) - $t0).TotalSeconds -lt $Seconds) {
  $m = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime
  $gp = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like "*$Match*" -and $_.CommandLine -like "*--type=gpu-process*" }
  foreach ($g in $gp) {
    $p = Get-Process -Id $g.ProcessId -ErrorAction SilentlyContinue
    if (-not $p) { continue }
    $top = $p.Threads | Sort-Object { $_.TotalProcessorTime } -Descending | Select-Object -First 1
    "{0:N1},{1},{2:N1},{3:N1},{4},{5},{6}" -f ((Get-Date) - $t0).TotalSeconds, $g.ProcessId, $p.TotalProcessorTime.TotalSeconds, $top.TotalProcessorTime.TotalSeconds, $top.Id, $p.Threads.Count, $m | Add-Content $Out
  }
  if (-not $gp) { "{0:N1},,,,,,{1}" -f ((Get-Date) - $t0).TotalSeconds, $m | Add-Content $Out }
  Start-Sleep -Seconds $Every
}
