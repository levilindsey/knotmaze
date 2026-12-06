# diag1206 dragcost: batch runner for drag.mjs (a copy of ../../K1643s12/run.ps1, quieter). Call it under
# scripts/perf_lock.ps1 for timings.
#   & .\run.ps1 -Batch <file> -Out <dir>
# Batch lines: name | port | query | ENV=v;ENV=v   ('#' comments). PROFILE=<name> maps to $env:TEMP\diagdragcost\prof\<name>
# (a throwaway profile, deleted at the lane's end). AFFINITY=<hex mask> starts node (and so Chrome and every child
# process, which inherit it) on those logical cores only. One line per run to stdout; each run's console in <name>.log.
param([Parameter(Mandatory)][string]$Batch, [Parameter(Mandatory)][string]$Out, [int]$CapMin = 9)
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$fails = 0
foreach ($line in Get-Content $Batch) {
  if ($line -match '^\s*(#|$)') { continue }
  $f = $line -split '\|' | ForEach-Object { $_.Trim() }
  $name = $f[0]; $port = $f[1]; $query = $f[2]; $envs = if ($f.Count -gt 3) { $f[3] } else { '' }
  $saved = @{}; $aff = $null
  foreach ($kv in ($envs -split ';' | Where-Object { $_ })) {
    $k, $v = $kv -split '=', 2
    if ($k -eq 'AFFINITY') { $aff = $v; continue }
    if ($k -eq 'PROFILE') { $v = Join-Path $env:TEMP "diagdragcost\prof\$v" }
    $saved[$k] = [Environment]::GetEnvironmentVariable($k); Set-Item "Env:$k" $v
  }
  $json = Join-Path $Out "$name.json"; $log = Join-Path $Out "$name.log"
  $t0 = Get-Date
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here 'drag.mjs'), "http://localhost:$port", $query, $json) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  $affSeen = ''
  if ($aff) {
    try { $p.ProcessorAffinity = [IntPtr][Convert]::ToInt64($aff, 16) } catch { "  affinity failed: $_" }
    # Check the inheritance: the browser process (node's chrome child) and its children, 10 s in.
    if (-not $p.WaitForExit(10000)) {
      $kids = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | Where-Object Name -eq 'chrome.exe')
      $all = @($kids) + @($kids | ForEach-Object { Get-CimInstance Win32_Process -Filter "ParentProcessId=$($_.ProcessId)" })
      $masks = $all | ForEach-Object { try { '{0:X}' -f [int64](Get-Process -Id $_.ProcessId -ErrorAction Stop).ProcessorAffinity } catch { '?' } } | Sort-Object -Unique
      $affSeen = " chrome procs $($all.Count) masks $($masks -join ',')"
    }
  }
  if (-not $p.WaitForExit($CapMin * 60000)) {
    $st = "KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue; $fails++
  } elseif ($p.ExitCode -ne 0) { $st = "FAILED exit $($p.ExitCode)"; $fails++ } else { $st = 'ok' }
  "$($t0.ToString('HH:mm:ss')) $name [$envs] $st $([int]((Get-Date) - $t0).TotalSeconds)s$affSeen"
  foreach ($k in $saved.Keys) { if ($null -eq $saved[$k]) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue } else { Set-Item "Env:$k" $saved[$k] } }
}
"$(Get-Date -Format HH:mm:ss) batch done, $fails failed"
exit $fails
