# K1626 s6: the master | stage 6 page (seq5.ps1 of s5, per maze). Serves two builds that
# scripts/preview.ps1 -BuildOnly made under $PvRoot (master on 5750, mine on 5751), runs cap6.mjs on both
# builds in parallel for each maze job (env EYES per maze, ZOOM 3 = the briefs' "medium x3"), stops the
# servers and composes one sheet per maze (compose4.py) and the page (s6_page.py). Run under the perf lock:
#   & scripts/perf_lock.ps1 -Owner "claude K1626 s6" -What "page shots" -Cmd "& '.claude/probes/K1626/seq6.ps1' -Master <sha> -Mine <sha>"
param([Parameter(Mandatory)][string]$Master, [Parameter(Mandatory)][string]$Mine, [string]$PvRoot = (Join-Path $env:TEMP 'k1626s6pv'),
  [string]$Jobs = '')
$ErrorActionPreference = 'Continue'
$wt = Split-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) -Parent
$pr = $PSScriptRoot
$o = Join-Path $pr 'out'
Set-Location $wt
$builds = @(@{ n = 'master'; sha = $Master; port = 5750 }, @{ n = 's6'; sha = $Mine; port = 5751 })
foreach ($b in $builds) {
  $b.out = Join-Path $PvRoot $b.sha
  if (-not (Test-Path "$($b.out)\index.html")) { "no build at $($b.out)"; exit 2 }
}
$A = 'FGH1HtvQeDjm6e4BII'
# maze -> link and EYES (s6_moved.py's top gains and worse places, A_3's spot, Levi's phone spot).
$mazeJobs = [ordered]@{
  A_3 = @("?3.$A", '@A_3spot:5.40:32.60,@A_3J36:30.09:20.62,@A_3J50:22.27:34.79,@A_3J18:2.68:27.64,@A_3J12:31.40:11.58,@A_3J29:19.18:14.12')
  A_4 = @("?4.$A", '@A_4J124:29.66:22.37')
  A_6 = @("?6.$A", '@A_6J14:30.25:8.13,@A_6J46:14.41:32.85')
  L   = @('?3.FCBQ1H6L4-6NPbeg8HHN09w', '138:282')
}
if ($Jobs) { foreach ($k in @($mazeJobs.Keys)) { if (-not ($Jobs.Split(',') -contains $k)) { $mazeJobs.Remove($k) } } }
foreach ($b in $builds) {
  $l = Get-NetTCPConnection -LocalPort $b.port -State Listen -ErrorAction SilentlyContinue
  if ($l) { "port $($b.port) is taken by pid $($l[0].OwningProcess): $((Get-CimInstance Win32_Process -Filter "ProcessId=$($l[0].OwningProcess)").CommandLine)"; exit 4 }
}
$procs = @()
try {
  foreach ($b in $builds) {
    $procs += Start-Process -FilePath 'npx.cmd' -ArgumentList @('vite', 'preview', '--outDir', $b.out, '--port', $b.port, '--strictPort') `
      -WorkingDirectory $wt -RedirectStandardOutput "$o\srv6_$($b.n).log" -RedirectStandardError "$o\srv6_$($b.n).err" -NoNewWindow -PassThru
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
      Start-Process -FilePath node -ArgumentList @("$pr\cap6.mjs", "http://localhost:$($b.port)", "$o\cap6_$($m)_$($b.n)", "$o\profile6_$($b.n)") `
        -WorkingDirectory $wt -RedirectStandardOutput "$o\cap6_$($m)_$($b.n).log" -RedirectStandardError "$o\cap6_$($m)_$($b.n).err" -NoNewWindow -PassThru
    }
    $cp | Wait-Process -Timeout 900 -ErrorAction SilentlyContinue
    foreach ($b in $builds) { "$m $($b.n): $(Get-Content "$o\cap6_$($m)_$($b.n).log" -Tail 1)" }
    python "$pr\compose4.py" "$o\cap6_$($m)_master=master" "$o\cap6_$($m)_s6=K1626 s6" "$o\sheet6_$m.png"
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
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('profile6_') } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
exit 0
