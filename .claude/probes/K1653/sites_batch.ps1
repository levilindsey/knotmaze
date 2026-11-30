# K1653 s1: run sites.mjs for each "name|port|query|ENV=v;ENV=v" line of a batch file, in order, then print each
# summary line (call it under scripts/perf_lock.ps1). Outputs and throwaway profiles under out\sites\.
# -Profile <dir under out\sites> reuses one profile for every run: a new profile compiles gf's programs first, which
# took over 5 min on the fix's first run (Df: compileWorker "compiling", passes 0; 9 s on a warm profile).
param([Parameter(Mandatory)][string]$Batch, [string]$Profile = '')
$here = $PSScriptRoot
$out = Join-Path $here 'out\sites'
New-Item -ItemType Directory $out -Force | Out-Null
foreach ($line in Get-Content (Join-Path $here $Batch)) {
  if (-not $line.Trim() -or $line.StartsWith('#')) { continue }
  $f = $line.Split('|') | ForEach-Object { $_.Trim() }
  $name = $f[0]; $port = $f[1]; $query = $f[2]
  $envs = @{}
  if ($f.Count -gt 3 -and $f[3]) { foreach ($kv in $f[3].Split(';')) { $k, $v = $kv.Split('=', 2); $envs[$k] = $v } }
  foreach ($k in $envs.Keys) { Set-Item "Env:$k" $envs[$k] }
  $prof = if ($Profile) { Join-Path $out $Profile } else { Join-Path $out "prof_$name" }
  $log = Join-Path $out "$name.log"
  & node (Join-Path $here 'sites.mjs') "http://localhost:$port" (Join-Path $out "$name.json") $prof $query *> $log
  foreach ($k in $envs.Keys) { Set-Item "Env:$k" $null }
  "${name}: " + ((Get-Content $log | Select-Object -Last 2) -join ' | ')
}
exit 0
