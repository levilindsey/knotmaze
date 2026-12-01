# K1650 s1: a batch of k1650perf.mjs runs, one Chrome per run. Run it under the perf lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1650 s1" -What "<what>" -Cmd "& '.claude\probes\K1650\perf.ps1' -Batch <file>"
# Batch lines: name | base | query | ENV=v;ENV=v   (# comments). COLD=1 with PROFILE=fresh makes a new profile per run
# (PROFILE=fresh -> $env:TEMP\k1650-cold-<name>, removed first and after).
param([Parameter(Mandatory)][string]$Batch, [string]$Out = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\perf" }
New-Item -ItemType Directory -Force $Out | Out-Null
foreach ($line in Get-Content $Batch) {
  if (-not $line.Trim() -or $line.Trim().StartsWith("#")) { continue }
  $p = $line -split "\|" | ForEach-Object { $_.Trim() }
  $name, $base, $query = $p[0], $p[1], $p[2]
  $envs = @{}
  if ($p.Count -gt 3 -and $p[3]) { foreach ($kv in $p[3] -split ";") { $k, $v = $kv -split "=", 2; $envs[$k.Trim()] = $v.Trim() } }
  $fresh = $false
  if ($envs["PROFILE"] -eq "fresh") { $envs["PROFILE"] = Join-Path $env:TEMP "k1650-cold-$name"; $fresh = $true }
  foreach ($k in $envs.Keys) { Set-Item "Env:$k" $envs[$k] }
  "== $name $(Get-Date -Format HH:mm:ss) $base ?$query $($p[3])"
  node "$here\k1650perf.mjs" $base $query (Join-Path $Out "$name.json") 2>&1
  foreach ($k in $envs.Keys) { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
  if ($fresh) { Start-Sleep 2; try { [System.IO.Directory]::Delete($envs["PROFILE"], $true) } catch { "profile not removed: $($_.Exception.Message)" } }
}
"done $(Get-Date -Format HH:mm:ss)"
