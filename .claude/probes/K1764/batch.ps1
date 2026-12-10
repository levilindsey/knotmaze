# K1764: runs k1764.mjs lines in order, one output line each to out\<Name>.log; stops at the first exit 3 (tab hidden or
# gone) or failure. A line is the argument list after the script, e.g. "load b1 5960 4.FGH1HtvQeDjm6e4BII c1".
param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string[]]$Lines)
$k = $PSScriptRoot
New-Item -ItemType Directory (Join-Path $k 'out') -Force | Out-Null
$log = Join-Path $k "out\$Name.log"
foreach ($l in $Lines) {
  $a = $l -split ' '
  $o = & node (Join-Path $k 'k1764.mjs') @a 2>&1 | Out-String
  $code = $LASTEXITCODE
  $line = "$(Get-Date -Format 'HH:mm:ss') [$code] $($o.Trim())"
  Add-Content -Path $log -Value $line -Encoding utf8
  Write-Output $line.Substring(0, [Math]::Min(400, $line.Length))
  if ($code -ne 0) { Write-Output "STOPPED at: $l"; exit $code }
}
exit 0
