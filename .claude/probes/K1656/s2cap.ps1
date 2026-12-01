# K1656 s1: K1635's s2cap.ps1 plus -Extra (query suffix passed to cap.ps1).
# K1635 s2: wait for a served build (port, sha7 in its preview log, the listener's command line naming -Root), then run
# cap.ps1 per maze group in parallel (one profile each), pinned and hashed from -PinTag.
#   pwsh s2cap.ps1 -Port 5780 -Sha 2bbbffe -Log out\preview_s2m.log -RootLike knotmaze-K1635-s2m -Tag w1 -Groups "A_5" [-Patch p.json]
param([Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$Sha, [Parameter(Mandatory)][string]$Log, [Parameter(Mandatory)][string]$RootLike,
      [Parameter(Mandatory)][string]$Tag, [Parameter(Mandatory)][string]$Groups, [string]$Patch = '', [string]$PinTag = 'm1', [string]$ProfPrefix = 'profM', [string]$Extra = '')
$here = $PSScriptRoot
$cap = Join-Path $here 'cap.ps1'
$logP = if ([IO.Path]::IsPathRooted($Log)) { $Log } else { Join-Path $here $Log }
$deadline = (Get-Date).AddMinutes(20)
while ((Get-Date) -lt $deadline) {
  $ok = $false
  try { $r = Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/" -TimeoutSec 5; $ok = $r.StatusCode -eq 200 } catch {}
  if ($ok -and (Test-Path $logP) -and ((Get-Content $logP -Raw) -match "Serving $Sha")) { break }
  Start-Sleep -Seconds 5
}
$conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $conn) { "no listener on $Port"; exit 2 }
$cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)").CommandLine
if ($cmd -notlike "*$RootLike*") { "listener on $Port is not ours: $cmd"; exit 2 }
"serving $Sha on $Port $(Get-Date -Format HH:mm:ss)"
$env:FRAME_TIMEOUT_MS = '480000'
$i = 0
$jobs = foreach ($g in ($Groups -split ';')) {
  $i++
  $a = @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', $Tag, '-Mazes', $g, '-Prof', "out\$ProfPrefix$i", '-PinFrom', $PinTag, '-HashFrom', $PinTag)
  if ($Patch) { $a += @('-Patch', $Patch) }
  if ($Extra) { $a += @('-Extra', $Extra) }
  Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $here "out\s2cap_${Tag}_$i.log")
}
$jobs | Wait-Process
"S2CAP $Tag DONE $(Get-Date -Format HH:mm:ss)"
