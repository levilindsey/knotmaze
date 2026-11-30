# K1653 s1 (copy of K1648 pxrun.ps1, which runs ..\K1648\pluckshot.mjs): run a batch of pluckshot.mjs runs in order, one Chrome profile (prof\<Profile>), outputs out\px\<name>.
#   & .\pxrun.ps1 -Batch px1.txt -Profile px1
# Batch lines: name | port | query | ENV=v;ENV=v   ('#' comments). A run past -CapMin is killed (its Chrome with it).
param([Parameter(Mandatory)][string]$Batch, [Parameter(Mandatory)][string]$Profile, [int]$CapMin = 12)
$here = $PSScriptRoot
$prof = Join-Path $here "prof\$Profile"
foreach ($line in Get-Content (Join-Path $here $Batch)) {
  if ($line -match '^\s*(#|$)') { continue }
  $f = $line -split '\|' | ForEach-Object { $_.Trim() }
  $name = $f[0]; $port = $f[1]; $query = $f[2]; $envs = if ($f.Count -gt 3) { $f[3] } else { '' }
  $saved = @{}
  foreach ($kv in ($envs -split ';' | Where-Object { $_ })) {
    $k, $v = $kv -split '=', 2
    $saved[$k] = [Environment]::GetEnvironmentVariable($k); Set-Item "Env:$k" $v
  }
  $out = Join-Path $here "out\px\$name"; New-Item -ItemType Directory -Force $out | Out-Null
  $log = Join-Path $here "out\px\$name.log"
  "$(Get-Date -Format HH:mm:ss) RUN $name :$port ?$query [$envs]"
  $p = Start-Process -FilePath node -ArgumentList @((Join-Path $here '..\K1648\pluckshot.mjs'), "http://localhost:$port", "`"$out`"", "`"$prof`"", "`"$query`"") -NoNewWindow -PassThru -RedirectStandardOutput $log -RedirectStandardError "$log.err"
  if (-not $p.WaitForExit($CapMin * 60000)) {
    "  KILLED at $CapMin min"
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  } elseif ($p.ExitCode -ne 0) { "  FAILED exit $($p.ExitCode)" }
  Get-Content $log | Select-String -Pattern 'hash|pluck |stamp|done' | ForEach-Object { "  " + $_.Line.Substring(0, [Math]::Min(200, $_.Line.Length)) }
  Get-Content "$log.err" -ErrorAction SilentlyContinue | Select-Object -Last 3 | ForEach-Object { "  ERR $_" }
  foreach ($k in $saved.Keys) { Set-Item "Env:$k" $saved[$k] }
}
"$(Get-Date -Format HH:mm:ss) batch done"
