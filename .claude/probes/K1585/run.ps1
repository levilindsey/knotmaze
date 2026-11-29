# K1585 s1: serve one commit (scripts/preview.ps1 -Ref, its own -Root), check the listener serves that build, warm each
# stream's profile once (WARM=1 on A_3), capture the streams in parallel (one profile each), stop the server.
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1585 s1" -What "K1585 caps" -Cmd "& '<this>' -Ref origin/master -Port 5770 -Tag m0"
param([Parameter(Mandatory)][string]$Ref, [int]$Port = 5770, [Parameter(Mandatory)][string]$Tag, [string]$Streams = 'A_3,L;A_4;A_6',
      [string]$PinFrom = '', [string]$HashFrom = '', [string]$PatchF = '', [switch]$NoWarm, [string]$ProfPrefix = 'prof', [switch]$Scene)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$repo = (git -C $here rev-parse --show-toplevel).Trim()
$sha = (git -C $repo rev-parse $Ref).Trim(); $s7 = $sha.Substring(0, 7)
$root = Join-Path $env:TEMP "kmK1585-$Tag"
$out = Join-Path $here 'out'; New-Item -ItemType Directory $out -Force | Out-Null
$cap = Join-Path $here 'cap.ps1'; $log = Join-Path $out "preview_$Tag.log"
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port busy" }
$proc = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $repo 'scripts/preview.ps1'), '-Port', "$Port", '-Ref', $sha, '-Root', $root) -PassThru -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
try {
  $deadline = (Get-Date).AddSeconds(900); $ready = $false
  while ((Get-Date) -lt $deadline) {
    if ($proc.HasExited) { throw "preview $sha exited; see $log" }
    try { $r = Invoke-WebRequest -UseBasicParsing "http://127.0.0.1:$Port/" -TimeoutSec 5; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch { Start-Sleep -Seconds 5 }
  }
  if (-not $ready) { throw "preview $sha not ready in 900s" }
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen | Select-Object -First 1
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)").CommandLine
  if ($cmd -notlike "*$root*") { throw "listener on $Port is not this run's preview: $cmd" }
  if ((Get-Content $log -Raw) -notmatch "Serving $s7") { throw "preview log does not serve $s7" }
  "preview $sha on $Port ready $(Get-Date -Format HH:mm:ss)"
  $env:FRAME_TIMEOUT_MS = '480000'
  $S = @($Streams -split ';')
  if (-not $NoWarm) {
    $env:WARM = '1'
    $wj = foreach ($i in 1..$S.Count) { Start-Process pwsh -ArgumentList @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', "warm_${Tag}_$i", '-Mazes', 'A_3', '-Prof', "out\$ProfPrefix$i") -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "warm_${Tag}_$i.log") }
    $wj | Wait-Process; $env:WARM = $null; "warm done $(Get-Date -Format HH:mm:ss)"
  }
  $i = 0
  $jobs = foreach ($s in $S) {
    $i++
    $a = @('-NoProfile', '-File', $cap, '-Port', $Port, '-Tag', $Tag, '-Mazes', $s, '-Prof', "out\$ProfPrefix$i")
    if ($PinFrom) { $a += @('-PinFrom', $PinFrom) }; if ($HashFrom) { $a += @('-HashFrom', $HashFrom) }; if ($PatchF) { $a += @('-PatchF', $PatchF) }; if ($Scene) { $a += '-Scene' }
    Start-Process pwsh -ArgumentList $a -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $out "cap_${Tag}_$i.log")
  }
  $jobs | Wait-Process
  "CAPS $Tag DONE $(Get-Date -Format HH:mm:ss)"
} finally {
  $env:WARM = $null; $env:FRAME_TIMEOUT_MS = $null
  if (-not $proc.HasExited) { & taskkill.exe '/T' '/F' '/PID' $proc.Id 2>$null | Out-Null }
  Start-Sleep -Seconds 3
  if (Test-Path $root) {
    Get-ChildItem $root -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue | ForEach-Object { $_.Delete() }
    if (-not (Get-ChildItem $root -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue)) { Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue }
  }
  git -C $repo worktree prune 2>$null | Out-Null
  "preview stopped $(Get-Date -Format HH:mm:ss)"
}
$global:LASTEXITCODE = 0
