param([string]$Batch, [string]$Base = "http://localhost:5850")
# K1650 s2 batch runner: lines "name | query | ENV=v;ENV=v" -> node win.mjs (TOOL=heap: heap.mjs) <base> <query> out/<name>.json
# BASE=<url> in a line's env overrides -Base for that line.
$ErrorActionPreference = "Continue"
$dir = $PSScriptRoot
foreach ($line in Get-Content $Batch) {
  if (-not $line.Trim() -or $line.Trim().StartsWith("#")) { continue }
  $parts = $line.Split("|") | ForEach-Object { $_.Trim() }
  $name = $parts[0]; $query = $parts[1]; $envs = if ($parts.Count -gt 2) { $parts[2] } else { "" }
  $tool = "win.mjs"; $base2 = $Base
  $set = @()
  foreach ($kv in ($envs -split ";")) {
    if ($kv -match "^([A-Z_0-9]+)=(.*)$") {
      if ($Matches[1] -eq "TOOL") { $tool = "$($Matches[2]).mjs" }
      elseif ($Matches[1] -eq "BASE") { $base2 = $Matches[2] }
      else { [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], "Process"); $set += $Matches[1] }
    }
  }
  Write-Output "=== $name ($tool $base2 ?$query) $(Get-Date -Format HH:mm:ss)"
  & node (Join-Path $dir $tool) $base2 $query (Join-Path $dir "out\$name.json") 2>&1 | Select-Object -Last 3
  foreach ($k in $set) { Set-Item "Env:$k" $null }
}
