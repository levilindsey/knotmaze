# K1773 s2: log the CPU's clock once a second: % Processor Performance (x the 3.7 GHz base = the effective clock)
# over all logical processors and its max and min across them, and % Processor Utility.
#   pwsh freqsample.ps1 <out.txt> <seconds>
param([string]$OutFile, [int]$Seconds = 300)
$end = (Get-Date).AddSeconds($Seconds)
while ((Get-Date) -lt $end) {
  try {
    $cs = (Get-Counter -Counter '\Processor Information(*)\% Processor Performance', '\Processor Information(_Total)\% Processor Utility' -SampleInterval 1 -MaxSamples 1 -ErrorAction Stop).CounterSamples
    $perf = $cs | Where-Object { $_.Path -like '*% processor performance' }
    $tot = ($perf | Where-Object { $_.InstanceName -eq '_total' }).CookedValue
    $cores = $perf | Where-Object { $_.InstanceName -match '^\d+,\d+$' } | ForEach-Object { $_.CookedValue }
    $util = ($cs | Where-Object { $_.Path -like '*utility' }).CookedValue
    Add-Content $OutFile ("{0} perf {1:N1} max {2:N1} min {3:N1} util {4:N1}" -f (Get-Date -Format HH:mm:ss), $tot, ($cores | Measure-Object -Maximum).Maximum, ($cores | Measure-Object -Minimum).Minimum, $util)
  } catch { Add-Content $OutFile "$(Get-Date -Format HH:mm:ss) ERR $_" }
}
