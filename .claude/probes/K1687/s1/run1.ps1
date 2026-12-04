# K1687 s1: capture from already-served builds (no servers started here). Run under scripts/perf_lock.ps1.
#   pwsh run1.ps1 -Port 5870 -Tag b -Mazes A_5,A_3 [-PinFrom b] [-HashFrom none|b] [-Extra '&gsh=background'] [-Streams 2]
# -Streams N splits -Mazes over N parallel cap.ps1 runs (profiles out\prof1..N, copied from prof1 when missing).
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes,
      [string]$PinFrom = '', [string]$HashFrom = 'none', [string]$Extra = '', [int]$Streams = 1, [string]$CapTool = '')
$here = $PSScriptRoot; $out = Join-Path $here 'out'; $cap = Join-Path $here 'cap.ps1'
$env:FRAME_TIMEOUT_MS = '480000'
$ms = @($Mazes -split ',' | Where-Object { $_ })
$groups = @{}; for ($i = 0; $i -lt $ms.Count; $i++) { $k = ($i % $Streams) + 1; $groups[$k] += @($ms[$i]) }
$jobs = foreach ($k in $groups.Keys) {
  $pd = Join-Path $out "prof$k"
  if ($k -gt 1 -and -not (Test-Path $pd) -and (Test-Path (Join-Path $out 'prof1'))) {
    Copy-Item (Join-Path $out 'prof1') $pd -Recurse; Get-ChildItem $pd -Force -Filter 'Singleton*' | ForEach-Object { [System.IO.File]::Delete($_.FullName) }
  }
  $a = @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', $Tag, '-Mazes', ($groups[$k] -join ','), '-Prof', "out\prof$k", '-OutRoot', $out, '-HashFrom', $HashFrom)
  if ($PinFrom) { $a += @('-PinFrom', $PinFrom) }
  if ($Extra) { $a += @('-Extra', $Extra) }
  if ($CapTool) { $a += @('-CapTool', $CapTool) }
  Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "cap_${Tag}_$k.log")
}
$jobs | Wait-Process
$env:FRAME_TIMEOUT_MS = $null
foreach ($m in $ms) { $l = Join-Path $out "$Tag\$m\cap.log"; $h = if (Test-Path $l) { (Select-String -Path $l -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1).Matches.Value } else { 'no log' }; "$Tag $m $h" }
"RUN1 $Tag DONE $(Get-Date -Format HH:mm:ss)"
