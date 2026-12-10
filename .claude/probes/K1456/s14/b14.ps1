# K1456 S14: one FXC batch under the perf lock: fxcbatch.ps1 (s7) over the given files, results to <Log>.
#   pwsh b14.ps1 -Log <log> -List 'a.hlsl,b.hlsl,...' [-Par 6] [-Cores '1,2,3,7,8,9'] [-Flags 0xC000] [-DryRun]
param([Parameter(Mandatory)][string]$Log, [Parameter(Mandatory)][string]$List, [int]$Par = 6, [string]$Cores = '1,2,3,7,8,9',
  [int]$Flags = 0xC000, [switch]$DryRun)
$fb = Join-Path $PSScriptRoot '..\s7\fxcbatch.ps1'
$c = ($Cores -split ',' | Select-Object -First $Par) -join ','
$files = @($List -split ',' | Where-Object { $_ })
foreach ($f in $files) { if (-not (Test-Path $f)) { throw "missing $f" } }
if ($DryRun) { "dry: $($files.Count) files, par $Par, cores $c, flags $('0x{0:X}' -f $Flags)"; return }
& $fb -Log $Log -Flags $Flags -Par $Par -Cores $c -Files $files
