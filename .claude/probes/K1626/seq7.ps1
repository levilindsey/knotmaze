# K1626 s7: the master | A | A+law page (seq6.ps1 for three builds). Serves three builds that
# scripts/preview.ps1 -BuildOnly made under $PvRoot (master 5760, A 5761, A+law 5762), runs cap6.mjs on all
# three in parallel for each maze job (env EYES per maze, ZOOM 3 = "medium x3"), stops the servers and
# composes one sheet per maze (compose4.py). Run under the perf lock:
#   & scripts/perf_lock.ps1 -Owner "claude K1626 s7" -What "page shots" -Cmd "& '.claude/probes/K1626/seq7.ps1' -Master <sha> -A <sha> -Law <sha> -JobsFile <json>"
# JobsFile: {"A_3": ["?3.<blob>", "@name:x:y,..."], ...}
param([Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$A, [Parameter(Mandatory)][string]$Law,
  [Parameter(Mandatory)][string]$JobsFile, [string]$PvRoot = (Join-Path $env:TEMP 'k1626s7pv'))
$ErrorActionPreference = 'Continue'
$wt = Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
$pr = $PSScriptRoot
$o = Join-Path $pr 'out\s7'
New-Item -ItemType Directory -Force $o | Out-Null
Set-Location $wt
$builds = @(@{ n = 'master'; sha = $Master; port = 5760; t = 'master' }, @{ n = 'A'; sha = $A; port = 5761; t = 'A (K1636)' },
  @{ n = 'law'; sha = $Law; port = 5762; t = 'A+law' })
foreach ($b in $builds) {
  $b.out = Join-Path $PvRoot $b.sha
  if (-not (Test-Path "$($b.out)\index.html")) { "no build at $($b.out)"; exit 2 }
}
$mazeJobs = Get-Content $JobsFile -Raw | ConvertFrom-Json -AsHashtable
foreach ($b in $builds) {
  $l = Get-NetTCPConnection -LocalPort $b.port -State Listen -ErrorAction SilentlyContinue
  if ($l) { "port $($b.port) is taken by pid $($l[0].OwningProcess): $((Get-CimInstance Win32_Process -Filter "ProcessId=$($l[0].OwningProcess)").CommandLine)"; exit 4 }
}
$procs = @()
try {
  foreach ($b in $builds) {
    $procs += Start-Process -FilePath 'npx.cmd' -ArgumentList @('vite', 'preview', '--outDir', $b.out, '--port', $b.port, '--strictPort') `
      -WorkingDirectory $wt -RedirectStandardOutput "$o\srv7_$($b.n).log" -RedirectStandardError "$o\srv7_$($b.n).err" -NoNewWindow -PassThru
  }
  foreach ($b in $builds) {
    $t0 = Get-Date
    while (-not (Get-NetTCPConnection -LocalPort $b.port -State Listen -ErrorAction SilentlyContinue)) {
      if (((Get-Date) - $t0).TotalSeconds -gt 60) { "server $($b.port) did not start"; exit 3 }
      Start-Sleep -Milliseconds 500
    }
    $lp = (Get-NetTCPConnection -LocalPort $b.port -State Listen)[0].OwningProcess
    $cl = (Get-CimInstance Win32_Process -Filter "ProcessId=$lp").CommandLine
    if (-not $cl.Contains($b.out)) { "port $($b.port) serves something else: $cl"; exit 5 }
    "port $($b.port) serves $($b.out)"
  }
  foreach ($m in $mazeJobs.Keys) {
    $env:LINK = $mazeJobs[$m][0]; $env:EYES = $mazeJobs[$m][1]
    $env:W = '412'; $env:H = '924'; $env:DSF = '2'; $env:CLIP = '360'; $env:ZOOM = '3'; $env:SLEEPMS = '60000'
    $cp = foreach ($b in $builds) {
      Start-Process -FilePath node -ArgumentList @("$pr\cap6.mjs", "http://localhost:$($b.port)", "$o\cap7_$($m)_$($b.n)", "$o\profile7_$($b.n)") `
        -WorkingDirectory $wt -RedirectStandardOutput "$o\cap7_$($m)_$($b.n).log" -RedirectStandardError "$o\cap7_$($m)_$($b.n).err" -NoNewWindow -PassThru
    }
    $cp | Wait-Process -Timeout 900 -ErrorAction SilentlyContinue
    foreach ($b in $builds) { "$m $($b.n): $(Get-Content "$o\cap7_$($m)_$($b.n).log" -Tail 1)" }
    python "$pr\compose4.py" "$o\cap7_$($m)_master=master" "$o\cap7_$($m)_A=A (K1636)" "$o\cap7_$($m)_law=A+law" "$o\sheet7_$m.png"
  }
} finally {
  foreach ($p in $procs) {
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" -ErrorAction SilentlyContinue | ForEach-Object {
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($_.ProcessId)" -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
    Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  }
  foreach ($b in $builds) {
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($b.out) } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  }
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('profile7_') } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
exit 0
