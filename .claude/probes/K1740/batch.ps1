# K1740: runs k1740.mjs lines in order, one output line each to out\<Name>.log; stops at the first exit 3 (tab hidden or
# gone) or failure. A line is the argument list after the mode's script, e.g. "load r1 4.FGH1HtvQeDjm6e4BII gf".
param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][string[]]$Lines)
$k = $PSScriptRoot
$log = Join-Path $k "out\$Name.log"
Set-Location C:\Users\lsl\Repositories\knotmaze
foreach ($l in $Lines) {
  $a = $l -split ' '
  $o = & node (Join-Path $k 'k1740.mjs') @a 2>&1 | Out-String
  $code = $LASTEXITCODE
  $line = "$(Get-Date -Format 'HH:mm:ss') [$code] $($o.Trim())"
  Add-Content -Path $log -Value $line -Encoding utf8
  Write-Output $line.Substring(0, [Math]::Min(330, $line.Length))
  if ($code -ne 0) { Write-Output "STOPPED at: $l"; exit $code }
}
exit 0
