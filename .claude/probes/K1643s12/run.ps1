# K1643 s12: s1's run.ps1, running k1643s12.mjs (k1643.mjs + a profiled game phase); PROFILE=<name> maps to K1643s12\prof\<name> (call it under scripts/perf_lock.ps1).
#   & .\run.ps1 -Batch <file> -Out <dir>
# Batch lines: name | port | query | ENV=v;ENV=v   ('#' comments). PROFILE=warm maps to prof\warm (kept).
# A run past -CapMin is killed (its Chrome with it). -StopOnFail stops at the first failed run (smoke runs).
param([Parameter(Mandatory)][string]$Batch, [Parameter(Mandatory)][string]$Out, [int]$CapMin = 9, [switch]$StopOnFail)
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
$fails = 0
foreach ($line in Get-Content $Batch) {
  if ($line -match '^\s*(#|$)') { continue }
  $f = $line -split '\|' | ForEach-Object { $_.Trim() }
  $name = $f[0]; $port = $f[1]; $query = $f[2]; $envs = if ($f.Count -gt 3) { $f[3] } else { '' }
  $saved = @{}
  foreach ($kv in ($envs -split ';' | Where-Object { $_ })) {
    $k, $v = $kv -split '=', 2
    if ($k -eq 'PROFILE') { $v = Join-Path $here "prof\$v" }
    $saved[$k] = [Environment]::GetEnvironmentVariable($k); Set-Item "Env:$k" $v
  }
  $json = Join-Path $Out "$name.json"; $log = Join-Path $Out "$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name :$port ?$query [$envs]"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here 'k1643s12.mjs'), "http://localhost:$port", $query, $json) -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "  KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue; $fails++
  } elseif ($p.ExitCode -ne 0) { "  FAILED exit $($p.ExitCode)"; $fails++ }
  Get-Content $log | Select-String -Pattern '^\S+s (load|settle|rest|drag|mem0|mem1|game|DONE)' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(400, $_.Line.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR $_" }
  foreach ($k in $saved.Keys) { if ($null -eq $saved[$k]) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue } else { Set-Item "Env:$k" $saved[$k] } }
  if ($fails -and ($StopOnFail -or $name -like 'smoke*')) { break }
}
"$(Get-Date -Format HH:mm:ss) batch done, $fails failed"
exit $fails
