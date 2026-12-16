# K1805 s11c (cpu11c.ps1): every 2 s, the CPU (cores) of Chrome's processes by type (gpu, renderer, browser, utility)
# and of the machine's other processes, one line per sample, until <StopFile> exists. run11c.ps1 starts it.
param([Parameter(Mandatory)][string]$OutFile, [Parameter(Mandatory)][string]$StopFile)
$types = @{}
$prev = @{}
$t0 = Get-Date
while (-not (Test-Path $StopFile)) {
  $now = Get-Date
  $ps = Get-Process | Select-Object Id, Name, CPU
  $sum = [ordered]@{ gpu = 0.0; renderer = 0.0; browser = 0.0; utility = 0.0; other = 0.0 }
  $dt = if ($script:last) { ($now - $script:last).TotalSeconds } else { 0 }
  foreach ($p in $ps) {
    if ($null -eq $p.CPU) { continue }
    $d = if ($prev.ContainsKey($p.Id)) { $p.CPU - $prev[$p.Id] } else { 0 }
    $prev[$p.Id] = $p.CPU
    if ($dt -le 0) { continue }
    if ($p.Name -eq 'chrome') {
      if (-not $types.ContainsKey($p.Id)) {
        $cl = (Get-CimInstance Win32_Process -Filter "ProcessId=$($p.Id)" -ErrorAction SilentlyContinue).CommandLine
        $types[$p.Id] = if ($cl -match '--type=gpu-process') { 'gpu' } elseif ($cl -match '--type=renderer') { 'renderer' } elseif ($cl -match '--type=') { 'utility' } else { 'browser' }
      }
      $sum[$types[$p.Id]] += $d / $dt
    } else { $sum.other += $d / $dt }
  }
  $script:last = $now
  if ($dt -gt 0) { "$($now.ToString('HH:mm:ss')) " + (($sum.GetEnumerator() | ForEach-Object { "$($_.Key)=$([math]::Round($_.Value, 2))" }) -join ' ') | Out-File -Append -Encoding ASCII $OutFile }
  Start-Sleep -Milliseconds 2000
}
