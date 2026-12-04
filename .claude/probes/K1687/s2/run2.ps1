# K1687 s2: s1's run1.ps1 writing into this dir's out/ (s1's cap.ps1; pins, hashes and Chrome profiles from s1's out/).
#   pwsh run2.ps1 -Port 5870 -Tag b -Mazes A_5,A_3 [-PinFrom b] [-HashFrom none|b] [-Extra '&gsh=background'] [-Streams 2]
# Run under scripts/perf_lock.ps1, from already-served builds (no servers started here).
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Mazes,
      [string]$PinFrom = '', [string]$HashFrom = 'none', [string]$Extra = '', [int]$Streams = 1)
$here = $PSScriptRoot; $out = Join-Path $here 'out'; $s1 = Join-Path $here '..\s1'; $cap = Join-Path $s1 'cap.ps1'
$pinRoot = (Resolve-Path (Join-Path $s1 'out')).Path
New-Item -ItemType Directory $out -Force | Out-Null
$env:FRAME_TIMEOUT_MS = '480000'
$ms = @($Mazes -split ',' | Where-Object { $_ })
$groups = @{}; for ($i = 0; $i -lt $ms.Count; $i++) { $k = ($i % $Streams) + 1; $groups[$k] += @($ms[$i]) }
$jobs = foreach ($k in $groups.Keys) {
  $a = @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', $Tag, '-Mazes', ($groups[$k] -join ','), '-Prof', "out\prof$k", '-OutRoot', $out, '-PinRoot', $pinRoot, '-HashFrom', $HashFrom)
  if ($PinFrom) { $a += @('-PinFrom', $PinFrom) }
  if ($Extra) { $a += @('-Extra', $Extra) }
  Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "cap_${Tag}_$k.log")
}
$jobs | Wait-Process
$env:FRAME_TIMEOUT_MS = $null
foreach ($m in $ms) { $l = Join-Path $out "$Tag\$m\cap.log"; $h = if (Test-Path $l) { (Select-String -Path $l -Pattern 'done ([0-9a-f]{8})' | Select-Object -Last 1).Matches.Value } else { 'no log' }; "  $Tag $m $h" }
"RUN2 $Tag DONE $(Get-Date -Format HH:mm:ss)"
