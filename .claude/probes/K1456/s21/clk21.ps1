# K1456 S21: sample every logical processor's % Processor Time and % Processor Performance (clock against base,
# 3.7 GHz on the 5900X) once a second until the stop file exists. Lines: epochMs,cpu,timePct,perfPct.
#   pwsh clk21.ps1 -Out <csv> -Stop <file>
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string]$Stop)
$sw = [IO.StreamWriter]::new($Out, $false)
try {
  while (-not (Test-Path $Stop)) {
    $c = Get-Counter '\Processor Information(*)\% Processor Time', '\Processor Information(*)\% Processor Performance' -SampleInterval 1 -MaxSamples 1 -ErrorAction SilentlyContinue
    $t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $byCpu = @{}
    foreach ($s in $c.CounterSamples) {
      if ($s.InstanceName -notmatch '^\d+,(\d+)$') { continue }
      $k = [int]$Matches[1]; if (-not $byCpu.ContainsKey($k)) { $byCpu[$k] = @(0, 0) }
      if ($s.Path -match 'processor time') { $byCpu[$k][0] = [math]::Round($s.CookedValue, 1) } else { $byCpu[$k][1] = [math]::Round($s.CookedValue, 1) }
    }
    foreach ($k in ($byCpu.Keys | Sort-Object)) { $sw.WriteLine("$t,$k,$($byCpu[$k][0]),$($byCpu[$k][1])") }
    $sw.Flush()
  }
} finally { $sw.Dispose() }
