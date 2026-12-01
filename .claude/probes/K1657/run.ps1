# K1657 s1: check the listener on -Port is our preview (-RootLike in its command line, -Sha in its log), then run cap.ps1 per
# maze group in parallel (one profile each: out\prof<Tag-free index>). Run under scripts/perf_lock.ps1.
#   pwsh run.ps1 -Port 5780 -RootLike knotmaze-K1657-m -Log out\preview_m.log -Sha b94fab2af -Tag m -Groups "A_6,A_7;A_b,A_c;A_d" [-Extra '&tlk=both'] [-Patch p.json]
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$RootLike, [Parameter(Mandatory)][string]$Log, [Parameter(Mandatory)][string]$Sha,
      [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Groups, [string]$Extra = '', [string]$Patch = '', [string]$ProfPrefix = 'prof')
$here = $PSScriptRoot; $cap = Join-Path $here 'cap.ps1'
$logP = if ([IO.Path]::IsPathRooted($Log)) { $Log } else { Join-Path $here $Log }
if (-not ((Get-Content $logP -Raw) -match "Serving $Sha")) { "log $logP does not serve $Sha"; exit 2 }
$conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $conn) { "no listener on $Port"; exit 2 }
$cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)").CommandLine
if ($cmd -notlike "*$RootLike*") { "listener on $Port is not ours: $cmd"; exit 2 }
"serving $Sha on $Port $(Get-Date -Format HH:mm:ss)"
$env:FRAME_TIMEOUT_MS = '480000'
$i = 0
$jobs = foreach ($g in ($Groups -split ';')) {
  $i++
  $a = @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', $Tag, '-Mazes', $g, '-Prof', "out\$ProfPrefix$i")
  if ($Patch) { $a += @('-Patch', $Patch) }
  if ($Extra) { $a += @('-Extra', $Extra) }
  Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $here "out\run_${Tag}_$i.log")
}
$jobs | Wait-Process
foreach ($k in 1..$i) { Get-Content (Join-Path $here "out\run_${Tag}_$k.log") | Select-String '^==|done|no load|CAP' }
"RUN $Tag DONE $(Get-Date -Format HH:mm:ss)"; exit 0
